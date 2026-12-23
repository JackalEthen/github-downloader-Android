package store

import (
	"context"
	"database/sql"
)

const seededKey = "library_categories_seeded"
const categorySeedVersion = "2"

type Category struct {
	ID                int64
	Name, Icon, Color string
	SortOrder         int
}

// SeedCategories appends missing defaults once, including for existing v4
// libraries. An empty list after the user removes every category is intentional.
func (s *Store) SeedCategories(ctx context.Context, defaults, legacy []Category) (returnErr error) {
	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		return err
	}
	defer rollback(tx, &returnErr)
	var marker []byte
	switch err := tx.QueryRowContext(ctx, sqlGetSelectSettings, seededKey).Scan(&marker); err {
	case nil:
		// The original boolean marker predates preset artwork. Only fill in
		// untouched folder icons, without re-adding removed or renamed presets.
		if string(marker) != legacySeeded {
			return tx.Commit()
		}
		for _, c := range legacy {
			if _, err := tx.ExecContext(ctx, sqlUpdateSeedAppearance, c.Icon, c.Color, c.Name); err != nil {
				return err
			}
		}
	case sql.ErrNoRows:
		for _, c := range defaults {
			if _, err := tx.ExecContext(ctx, sqlSeedCategory, c.Name, c.Icon, c.Color); err != nil {
				return err
			}
		}
	default:
		return err
	}
	if _, err := tx.ExecContext(ctx, sqlPutInsertSettings, seededKey, []byte(categorySeedVersion)); err != nil {
		return err
	}
	return tx.Commit()
}

func (s *Store) Categories(ctx context.Context) ([]Category, error) {
	rows, err := s.db.QueryContext(ctx, sqlListCategories)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var list []Category
	for rows.Next() {
		var c Category
		if err := rows.Scan(&c.ID, &c.Name, &c.Icon, &c.Color, &c.SortOrder); err != nil {
			return nil, err
		}
		list = append(list, c)
	}
	return list, rows.Err()
}

func (s *Store) SaveCategory(ctx context.Context, c Category) (Category, error) {
	if c.Icon == emptyString {
		c.Icon = defaultCategoryIcon
	}
	if c.ID == unsetID {
		err := s.db.QueryRowContext(ctx, sqlCreateCategory, c.Name, c.Icon, c.Color).Scan(&c.ID, &c.SortOrder)
		return c, err
	}
	err := s.db.QueryRowContext(ctx, sqlUpdateCategory, c.Name, c.Icon, c.Color, c.ID).Scan(&c.SortOrder)
	return c, err
}

// CategoryDeletion lives only while the UI offers Undo. Read the actual
// membership in the same transaction as the delete, not from a UI snapshot.
type CategoryDeletion struct {
	Category Category
	entries  []int64
	movedTo  int64
}

func listCategoriesTx(ctx context.Context, tx *sql.Tx) ([]Category, error) {
	rows, err := tx.QueryContext(ctx, sqlListCategories)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var list []Category
	for rows.Next() {
		var c Category
		if err := rows.Scan(&c.ID, &c.Name, &c.Icon, &c.Color, &c.SortOrder); err != nil {
			return nil, err
		}
		list = append(list, c)
	}
	return list, rows.Err()
}

func (s *Store) DeleteCategory(ctx context.Context, id int64) (deleted CategoryDeletion, returnErr error) {
	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		return deleted, err
	}
	defer rollback(tx, &returnErr)
	rows, err := tx.QueryContext(ctx, sqlCategoryEntryIDs, id)
	if err != nil {
		return deleted, err
	}
	for rows.Next() {
		var entry int64
		if err = rows.Scan(&entry); err != nil {
			rows.Close()
			return deleted, err
		}
		deleted.entries = append(deleted.entries, entry)
	}
	if err = rows.Err(); err != nil {
		return deleted, err
	}
	list, err := listCategoriesTx(ctx, tx)
	if err != nil {
		return deleted, err
	}
	var target int64
	for _, other := range list {
		if other.ID != id {
			target = other.ID
			break
		}
	}
	if target == unsetID && len(deleted.entries) > emptyCount {
		var fallback Category
		fallback.Name = fallbackCategoryName
		fallback.Icon = defaultCategoryIcon
		if err = tx.QueryRowContext(ctx, sqlCreateCategory, fallback.Name, fallback.Icon, fallback.Color).Scan(&fallback.ID, &fallback.SortOrder); err != nil {
			return deleted, err
		}
		target = fallback.ID
	}
	if target != unsetID {
		if _, err = tx.ExecContext(ctx, sqlAssignCategoryEntries, target, id); err != nil {
			return deleted, err
		}
	}
	deleted.movedTo = target
	c := &deleted.Category
	err = tx.QueryRowContext(ctx, sqlDeleteCategory, id).Scan(&c.ID, &c.Name, &c.Icon, &c.Color, &c.SortOrder)
	if err != nil {
		return deleted, err
	}
	return deleted, tx.Commit()
}

// RepairCategories guarantees that every stored app points at a real,
// non-All category. It creates fallback only when an orphaned app exists.
func (s *Store) RepairCategories(ctx context.Context, fallback Category) (returnErr error) {
	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		return err
	}
	defer rollback(tx, &returnErr)
	var invalid bool
	if err = tx.QueryRowContext(ctx, sqlCategoryInvalidExists).Scan(&invalid); err != nil {
		return err
	}
	if !invalid {
		return tx.Commit()
	}
	list, err := listCategoriesTx(ctx, tx)
	if err != nil {
		return err
	}
	target := int64(0)
	for _, c := range list {
		if c.ID > 0 {
			target = c.ID
			break
		}
	}
	if target == 0 {
		if fallback.Name == emptyString {
			fallback.Name = fallbackCategoryName
		}
		if fallback.Icon == emptyString {
			fallback.Icon = defaultCategoryIcon
		}
		if err = tx.QueryRowContext(ctx, sqlCreateCategory, fallback.Name, fallback.Icon, fallback.Color).Scan(&fallback.ID, &fallback.SortOrder); err != nil {
			return err
		}
		target = fallback.ID
	}
	if _, err = tx.ExecContext(ctx, sqlAssignInvalidCategories, target); err != nil {
		return err
	}
	return tx.Commit()
}

// Restore only still-unassigned entries. A later assignment or removal wins.
func (s *Store) RestoreCategory(ctx context.Context, deleted CategoryDeletion) (moves []CategoryMove, returnErr error) {
	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		return nil, err
	}
	defer rollback(tx, &returnErr)
	c := deleted.Category
	if _, err = tx.ExecContext(ctx, sqlRestoreCategory, c.ID, c.Name, c.Icon, c.Color, c.SortOrder); err != nil {
		return nil, err
	}
	for _, id := range deleted.entries {
		result, err := tx.ExecContext(ctx, sqlRestoreCategoryEntry, c.ID, id, deleted.movedTo)
		if err != nil {
			return nil, err
		}
		n, err := result.RowsAffected()
		if err != nil {
			return nil, err
		}
		if n == oneRow {
			moves = append(moves, CategoryMove{EntryID: id, To: c.ID})
		}
	}
	return moves, tx.Commit()
}

func (s *Store) OrderCategories(ctx context.Context, list []Category) (returnErr error) {
	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		return err
	}
	defer rollback(tx, &returnErr)
	for i, c := range list {
		var id int64
		if err := tx.QueryRowContext(ctx, sqlSetCategoryOrder, i, c.ID).Scan(&id); err != nil {
			return err
		}
	}
	return tx.Commit()
}

// CategoryMove also describes an undo. A stale selection must never overwrite a newer move.
type CategoryMove struct{ EntryID, From, To int64 }

func (s *Store) MoveApps(ctx context.Context, moves []CategoryMove) (returnErr error) {
	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		return err
	}
	defer rollback(tx, &returnErr)
	for _, m := range moves {
		result, err := tx.ExecContext(ctx, sqlMoveEntry, m.To, m.EntryID, m.From)
		if err != nil {
			return err
		}
		n, err := result.RowsAffected()
		if err != nil {
			return err
		}
		if n != oneRow {
			return sql.ErrNoRows
		}
	}
	return tx.Commit()
}

const (
	defaultCategoryIcon  = "folder"
	fallbackCategoryName = "未分类"
	legacySeeded         = "true"

	sqlCategoryEntryIDs        = `SELECT id FROM active_library_entries WHERE category_id=?`
	sqlCategoryInvalidExists   = `SELECT EXISTS(SELECT 1 FROM library_entries WHERE category_id<=0 OR category_id NOT IN (SELECT id FROM library_categories WHERE id>0))`
	sqlAssignInvalidCategories = `UPDATE library_entries SET category_id=? WHERE category_id<=0 OR category_id NOT IN (SELECT id FROM library_categories WHERE id>0)`
	sqlAssignCategoryEntries   = `UPDATE library_entries SET category_id=? WHERE category_id=?`
	sqlMoveEntry               = `UPDATE library_entries SET category_id=?
   WHERE id=? AND removed_at=-9223372036854775808 AND category_id=?`
	sqlCreateCategory = `INSERT INTO library_categories(name,icon,color,sort_order)
 SELECT ?,?,?,COALESCE(MAX(sort_order),-1)+1 FROM library_categories WHERE id>0 RETURNING id,sort_order`
	sqlDeleteCategory       = `DELETE FROM library_categories WHERE id=? AND id>0 RETURNING id,name,icon,color,sort_order`
	sqlListCategories       = `SELECT id,name,icon,color,sort_order FROM library_categories WHERE id>0 ORDER BY sort_order,id`
	sqlRestoreCategory      = `INSERT INTO library_categories(id,name,icon,color,sort_order) VALUES(?,?,?,?,?)`
	sqlRestoreCategoryEntry = `UPDATE library_entries SET category_id=? WHERE id=? AND category_id=? AND removed_at=-9223372036854775808`
	sqlSeedCategory         = `INSERT INTO library_categories(name,icon,color,sort_order)
 VALUES(?,?,?,(SELECT COALESCE(MAX(sort_order),-1)+1 FROM library_categories WHERE id>0))
 ON CONFLICT DO NOTHING`
	sqlSetCategoryOrder     = `UPDATE library_categories SET sort_order=? WHERE id=? AND id>0 RETURNING id`
	sqlUpdateCategory       = `UPDATE library_categories SET name=?,icon=?,color=? WHERE id=? AND id>0 RETURNING sort_order`
	sqlUpdateSeedAppearance = `UPDATE library_categories SET icon=?,color=?
 WHERE id>0 AND name=? COLLATE BINARY AND icon='folder' AND color=''`
)
