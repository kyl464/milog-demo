package handlers

import (
	"bytes"
	"encoding/base64"
	"io"
	"log"
	"net/http"
	"strconv"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/luvky/milog-backend/internal/database"
	"github.com/luvky/milog-backend/internal/middleware"
	"github.com/luvky/milog-backend/internal/models"
	"github.com/luvky/milog-backend/internal/services"
)

type FoodLogHandler struct {
	gemini *services.GeminiService
	cld    *services.CloudinaryService
}

func NewFoodLogHandler(gemini *services.GeminiService, cld *services.CloudinaryService) *FoodLogHandler {
	return &FoodLogHandler{gemini: gemini, cld: cld}
}

func (h *FoodLogHandler) Create(c *gin.Context) {
	userId := middleware.GetUserID(c)

	var body struct {
		FoodName      string           `json:"food_name" binding:"required"`
		PortionDesc   string           `json:"portion_desc" binding:"required"`
		Nutrition     models.Nutrition `json:"nutrition"`
		ImageURL      string           `json:"image_url"`
		IsAiGenerated bool             `json:"is_ai_generated"`
		LogDate       string           `json:"log_date"`
	}

	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"success": false, "message": "Invalid request body"})
		return
	}

	logDate := time.Now()
	if body.LogDate != "" {
		if t, err := time.Parse(time.RFC3339, body.LogDate); err == nil {
			logDate = t
		}
	}

	finalImageUrl := body.ImageURL
	// If ImageURL is a base64 string, upload it to Cloudinary
	if strings.HasPrefix(body.ImageURL, "data:image") {
		// Extract base64 part
		parts := strings.SplitN(body.ImageURL, ",", 2)
		if len(parts) == 2 {
			data, err := base64.StdEncoding.DecodeString(parts[1])
			if err == nil {
				url, uploadErr := h.cld.UploadImage(c.Request.Context(), bytes.NewReader(data), "manual_meals")
				if uploadErr == nil {
					finalImageUrl = url
				} else {
					log.Printf("Failed to upload manual base64 image: %v", uploadErr)
				}
			}
		}
	}

	foodLog := models.FoodLog{
		UserID:        userId,
		FoodName:      body.FoodName,
		PortionDesc:   body.PortionDesc,
		Calories:      body.Nutrition.Calories,
		Protein:       body.Nutrition.Protein,
		Carbs:         body.Nutrition.Carbs,
		Fat:           body.Nutrition.Fat,
		ImageURL:      finalImageUrl,
		IsAiGenerated: body.IsAiGenerated,
		LogDate:       logDate,
		MealType:      models.GetMealType(logDate),
	}

	if err := database.DB.Create(&foodLog).Error; err != nil {
		log.Printf("DATABASE CREATE ERROR: %v", err)
		c.JSON(http.StatusInternalServerError, gin.H{"success": false, "message": "Failed to log food: " + err.Error()})
		return
	}

	c.JSON(http.StatusCreated, gin.H{
		"success": true,
		"message": "Food logged successfully",
		"data":    gin.H{"foodLog": foodLog},
	})
}

func (h *FoodLogHandler) List(c *gin.Context) {
	userId := middleware.GetUserID(c)
	date := c.Query("date")
	limitStr := c.Query("limit")
	pageStr := c.Query("page")

	limit, _ := strconv.Atoi(limitStr)
	if limit <= 0 { limit = 50 }
	page, _ := strconv.Atoi(pageStr)
	if page <= 0 { page = 1 }

	query := database.DB.Where("user_id = ?", userId)
	if date != "" {
		t, err := time.Parse("2006-01-02", date)
		if err == nil {
			start := time.Date(t.Year(), t.Month(), t.Day(), 0, 0, 0, 0, t.Location())
			end := start.Add(24 * time.Hour)
			query = query.Where("log_date >= ? AND log_date < ?", start, end)
		}
	} else if startDate := c.Query("startDate"); startDate != "" {
		if s, err := time.Parse("2006-01-02", startDate); err == nil {
			start := time.Date(s.Year(), s.Month(), s.Day(), 0, 0, 0, 0, s.Location())
			query = query.Where("log_date >= ?", start)
			
			if endDate := c.Query("endDate"); endDate != "" {
				if e, err := time.Parse("2006-01-02", endDate); err == nil {
					end := time.Date(e.Year(), e.Month(), e.Day(), 23, 59, 59, 0, e.Location())
					query = query.Where("log_date <= ?", end)
				}
			}
		}
	}

	var logs []models.FoodLog
	var total int64
	query.Model(&models.FoodLog{}).Count(&total)
	query.Order("log_date DESC").Offset((page - 1) * limit).Limit(limit).Find(&logs)

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"data": gin.H{
			"foodLogs": logs,
			"pagination": gin.H{
				"total": total,
				"page":  page,
				"pages": (int(total) + limit - 1) / limit,
			},
		},
	})
}

func (h *FoodLogHandler) TodaySummary(c *gin.Context) {
	userId := middleware.GetUserID(c)
	now := time.Now()
	start := time.Date(now.Year(), now.Month(), now.Day(), 0, 0, 0, 0, now.Location())
	end := start.Add(24 * time.Hour)

	var logs []models.FoodLog
	database.DB.Where("user_id = ? AND log_date >= ? AND log_date < ?", userId, start, end).Order("log_date DESC").Find(&logs)

	var totals struct {
		Calories float64 `json:"calories"`
		Protein  float64 `json:"protein"`
		Carbs    float64 `json:"carbs"`
		Fat      float64 `json:"fat"`
	}

	for _, log := range logs {
		totals.Calories += log.Calories
		totals.Protein += log.Protein
		totals.Carbs += log.Carbs
		totals.Fat += log.Fat
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"data": gin.H{
			"logs":   logs,
			"totals": totals,
			"count":  len(logs),
		},
	})
}

func (h *FoodLogHandler) Analyze(c *gin.Context) {
	userId := middleware.GetUserID(c)

	// Check subscription tier and enforce limits for free users
	var user models.User
	database.DB.First(&user, userId)

	if user.SubscriptionTier != "premium" {
		// Count today's AI scans
		now := time.Now()
		todayStart := time.Date(now.Year(), now.Month(), now.Day(), 0, 0, 0, 0, now.Location())
		todayEnd := todayStart.Add(24 * time.Hour)

		var aiScanCount int64
		database.DB.Model(&models.FoodLog{}).
			Where("user_id = ? AND is_ai_generated = ? AND log_date >= ? AND log_date < ?", userId, true, todayStart, todayEnd).
			Count(&aiScanCount)

		if aiScanCount >= 1 {
			c.JSON(http.StatusTooManyRequests, gin.H{
				"success": false,
				"message": "LIMIT_REACHED",
				"data": gin.H{
					"limit":  1,
					"used":   aiScanCount,
					"tier":   user.SubscriptionTier,
				},
			})
			return
		}
	}

	file, header, err := c.Request.FormFile("image")
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"success": false, "message": "No image uploaded"})
		return
	}
	defer file.Close()

	buf, err := io.ReadAll(file)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"success": false, "message": "Failed to read image"})
		return
	}

	mimeType := header.Header.Get("Content-Type")

	// Upload to Cloudinary
	url, err := h.cld.UploadImage(c.Request.Context(), bytes.NewReader(buf), "meals")
	if err != nil {
		log.Printf("Cloudinary Upload Error: %v", err)
		// We can continue even if upload fails, just won't have a persistent image URL
	}

	res, err := h.gemini.AnalyzeFood(c.Request.Context(), buf, mimeType)
	if err != nil {
		log.Printf("AI Analysis Error: %v", err)
		c.JSON(http.StatusInternalServerError, gin.H{"success": false, "message": "AI analysis failed: " + err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"data": gin.H{
			"analysis":  res,
			"image_url": url,
		},
	})
}

func (h *FoodLogHandler) Reanalyze(c *gin.Context) {
	var body struct {
		FoodName string `json:"food_name" binding:"required"`
	}

	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"success": false, "message": "Invalid request body"})
		return
	}

	res, err := h.gemini.AnalyzeFoodByText(c.Request.Context(), body.FoodName)
	if err != nil {
		log.Printf("AI Reanalysis Error: %v", err)
		c.JSON(http.StatusInternalServerError, gin.H{"success": false, "message": "AI analysis failed: " + err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"data":    res,
	})
}

func (h *FoodLogHandler) Detail(c *gin.Context) {
	userId := middleware.GetUserID(c)
	id := c.Param("id")

	var foodLog models.FoodLog
	if err := database.DB.Where("id = ? AND user_id = ?", id, userId).First(&foodLog).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"success": false, "message": "Log not found"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"data":    gin.H{"foodLog": foodLog},
	})
}

func (h *FoodLogHandler) Delete(c *gin.Context) {
	userId := middleware.GetUserID(c)
	id := c.Param("id")

	if err := database.DB.Where("id = ? AND user_id = ?", id, userId).Delete(&models.FoodLog{}).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"success": false, "message": "Failed to delete log"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"message": "Food log deleted",
	})
}

func (h *FoodLogHandler) Insight(c *gin.Context) {
	userId := middleware.GetUserID(c)
	id := c.Param("id")

	// Premium gate
	var user models.User
	database.DB.First(&user, userId)
	if user.SubscriptionTier != "premium" {
		c.JSON(http.StatusForbidden, gin.H{
			"success": false,
			"message": "PREMIUM_REQUIRED",
			"data":    gin.H{"feature": "meal_insight"},
		})
		return
	}

	var foodLog models.FoodLog
	if err := database.DB.Where("id = ? AND user_id = ?", id, userId).First(&foodLog).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"success": false, "message": "Log not found"})
		return
	}

	forceRefresh := c.Query("refresh") == "true"

	if foodLog.AiInsight != "" && !forceRefresh {
		c.JSON(http.StatusOK, gin.H{
			"success": true,
			"data":    gin.H{"insight": foodLog.AiInsight, "cached": true},
		})
		return
	}

	insight, err := h.gemini.GenerateMealInsight(c.Request.Context(), foodLog.FoodName, foodLog.Calories, foodLog.Protein, foodLog.Carbs, foodLog.Fat)
	if err != nil {
		log.Printf("AI Insight Error: %v", err)
		c.JSON(http.StatusInternalServerError, gin.H{"success": false, "message": "Failed to generate insight"})
		return
	}

	foodLog.AiInsight = insight
	database.DB.Save(&foodLog)

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"data":    gin.H{"insight": insight, "cached": false},
	})
}

func (h *FoodLogHandler) DashboardInsight(c *gin.Context) {
	userId := middleware.GetUserID(c)

	// Premium gate
	var user models.User
	database.DB.First(&user, userId)
	if user.SubscriptionTier != "premium" {
		c.JSON(http.StatusForbidden, gin.H{
			"success": false,
			"message": "PREMIUM_REQUIRED",
			"data":    gin.H{"feature": "dashboard_insight"},
		})
		return
	}

	now := time.Now()
	todayStr := now.Format("2006-01-02")

	// 1. Check for cached insight
	var cached models.UserInsight
	if err := database.DB.Where("user_id = ? AND date = ?", userId, todayStr).First(&cached).Error; err == nil {
		c.JSON(http.StatusOK, gin.H{
			"success": true,
			"data":    gin.H{"insight": cached.Insight, "cached": true},
		})
		return
	}

	// 2. User already fetched above for premium gate

	// 3. Fetch Yesterday's Totals
	yesterday := now.AddDate(0, 0, -1)
	yStart := time.Date(yesterday.Year(), yesterday.Month(), yesterday.Day(), 0, 0, 0, 0, yesterday.Location())
	yEnd := yStart.Add(24 * time.Hour)

	var yLogs []models.FoodLog
	database.DB.Where("user_id = ? AND log_date >= ? AND log_date < ?", userId, yStart, yEnd).Find(&yLogs)

	var yTotals models.Nutrition
	for _, l := range yLogs {
		yTotals.Calories += l.Calories
		yTotals.Protein += l.Protein
		yTotals.Carbs += l.Carbs
		yTotals.Fat += l.Fat
	}

	// 4. Fetch Today's Data
	tStart := time.Date(now.Year(), now.Month(), now.Day(), 0, 0, 0, 0, now.Location())
	tEnd := tStart.Add(24 * time.Hour)

	var tLogs []models.FoodLog
	database.DB.Where("user_id = ? AND log_date >= ? AND log_date < ?", userId, tStart, tEnd).Find(&tLogs)

	var tTotals models.Nutrition
	for _, l := range tLogs {
		tTotals.Calories += l.Calories
		tTotals.Protein += l.Protein
		tTotals.Carbs += l.Carbs
		tTotals.Fat += l.Fat
	}

	// 5. Generate with AI
	insight, err := h.gemini.GenerateDashboardInsight(c.Request.Context(), user.FirstName+" "+user.LastName, yTotals, tTotals, tLogs)
	if err != nil {
		log.Printf("Dashboard Insight Error: %v", err)
		c.JSON(http.StatusInternalServerError, gin.H{"success": false, "message": "Failed to generate dashboard insight"})
		return
	}

	// 6. Cache it
	newInsight := models.UserInsight{
		UserID:  userId,
		Date:    todayStr,
		Insight: insight,
	}
	database.DB.Create(&newInsight)

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"data":    gin.H{"insight": insight, "cached": false},
	})
}
