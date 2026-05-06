package models

import (
	"time"
)

type UserInsight struct {
	ID        uint      `gorm:"primaryKey" json:"id"`
	UserID    uint      `gorm:"not null;index" json:"user_id"`
	Date      string    `gorm:"not null;index" json:"date"` // format: "2006-01-02"
	Insight   string    `gorm:"type:text" json:"insight"`
	CreatedAt time.Time `json:"created_at"`
}
