package models

import (
	"time"
)

type OrderStatus string

const (
	OrderPending   OrderStatus = "pending"
	OrderSuccess   OrderStatus = "success"
	OrderFailed    OrderStatus = "failed"
	OrderCancelled OrderStatus = "cancelled"
)

type Order struct {
	ID              uint        `gorm:"primaryKey" json:"id"`
	UserID          uint        `gorm:"not null" json:"user_id"`
	MerchantOrderId string      `gorm:"unique;not null" json:"merchant_order_id"`
	Reference       string      `json:"reference"`
	Amount          int         `gorm:"not null" json:"amount"`
	Plan            string      `gorm:"not null" json:"plan"` // monthly, semi, annual
	Status          OrderStatus `gorm:"default:'pending'" json:"status"`
	CreatedAt       time.Time   `json:"created_at"`
	UpdatedAt       time.Time   `json:"updated_at"`
}
