package models

import (
	"time"
)

type Nutrition struct {
	Calories float64 `json:"calories"`
	Protein  float64 `json:"protein"`
	Carbs    float64 `json:"carbs"`
	Fat      float64 `json:"fat"`
}

type FoodLog struct {
	ID            uint      `gorm:"primaryKey" json:"id"`
	UserID        uint      `gorm:"not null;index" json:"user_id"`
	ImageURL      string    `json:"image_url"`
	FoodName      string    `gorm:"not null" json:"food_name"`
	PortionDesc   string    `gorm:"not null" json:"portion_desc"`
	LogDate       time.Time `gorm:"default:now();index" json:"log_date"`
	
	// Nutrition (Flattened in DB by GORM by default or as fields)
	Calories float64 `gorm:"column:nut_calories" json:"calories"`
	Protein  float64 `gorm:"column:nut_protein" json:"protein"`
	Carbs    float64 `gorm:"column:nut_carbs" json:"carbs"`
	Fat      float64 `gorm:"column:nut_fat" json:"fat"`

	IsAiGenerated bool   `gorm:"default:false" json:"is_ai_generated"`
	AiInsight     string `json:"ai_insight"`
	MealType      string `gorm:"column:meal_type;default:'snack'" json:"meal_type"`
	
	CreatedAt time.Time `json:"created_at"`
}

func GetMealType(t time.Time) string {
	hour := t.Hour()
	switch {
	case hour >= 5 && hour < 11:
		return "breakfast"
	case hour >= 11 && hour < 15:
		return "lunch"
	case hour >= 15 && hour < 18:
		return "snack"
	case hour >= 18 && hour < 22:
		return "dinner"
	default:
		return "late_night"
	}
}
