package handlers

import (
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/luvky/milog-backend/internal/database"
	"github.com/luvky/milog-backend/internal/middleware"
	"github.com/luvky/milog-backend/internal/models"
)

type GamificationHandler struct{}

func NewGamificationHandler() *GamificationHandler {
	return &GamificationHandler{}
}

func (h *GamificationHandler) GetStats(c *gin.Context) {
	userId := middleware.GetUserID(c)

	var user models.User
	if err := database.DB.First(&user, userId).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"success": false, "message": "User not found"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"data": gin.H{
			"xp":            user.XP,
			"level":         user.Level,
			"coins":         user.Coins,
			"xpToNextLevel": 100 - (user.XP % 100),
			"xpProgress":    user.XP % 100,
			"currentStreak": user.CurrentStreak,
			"longestStreak": user.LongestStreak,
		},
	})
}

func (h *GamificationHandler) GetCalendar(c *gin.Context) {
	userId := middleware.GetUserID(c)
	monthStr := c.Query("month") // YYYY-MM

	var user models.User
	database.DB.First(&user, userId)
	target := user.TargetTDEE
	if target == 0 {
		target = 2400 // Fallback
	}

	var year, month int
	if monthStr != "" {
		t, err := time.Parse("2006-01", monthStr)
		if err == nil {
			year, month = t.Year(), int(t.Month())
		} else {
			now := time.Now()
			year, month = now.Year(), int(now.Month())
		}
	} else {
		now := time.Now()
		year, month = now.Year(), int(now.Month())
		monthStr = now.Format("2006-01")
	}

	start := time.Date(year, time.Month(month), 1, 0, 0, 0, 0, time.Local)
	end := start.AddDate(0, 1, 0)

	var logs []models.FoodLog
	database.DB.Where("user_id = ? AND log_date >= ? AND log_date < ?", userId, start, end).Order("log_date ASC").Find(&logs)

	// Group by date
	dayMap := make(map[string]map[string]interface{})
	for _, log := range logs {
		key := log.LogDate.Format("2006-01-02")
		if _, exists := dayMap[key]; !exists {
			dayMap[key] = map[string]interface{}{
				"date":          key,
				"logsCount":     0,
				"totalCalories": 0.0,
				"goalReached":   false,
			}
		}
		dayMap[key]["logsCount"] = dayMap[key]["logsCount"].(int) + 1
		dayMap[key]["totalCalories"] = dayMap[key]["totalCalories"].(float64) + log.Calories
	}

	// Check for goal reached (usually 85-115% of TDEE is a good target for maintenance, but user said "when target reached")
	// If it's a calorie goal, let's say >= 90% of TDEE
	var days []interface{}
	for _, day := range dayMap {
		if day["totalCalories"].(float64) >= float64(target)*0.9 {
			day["goalReached"] = true
		}
		days = append(days, day)
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"data": gin.H{
			"month": monthStr,
			"days":  days,
			"tdee":  target,
		},
	})
}
