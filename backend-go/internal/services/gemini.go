package services

import (
	"context"
	"encoding/json"
	"fmt"
	"log"
	"strings"
	"sync"
	"sync/atomic"

	"github.com/google/generative-ai-go/genai"
	"github.com/luvky/milog-backend/internal/config"
	"github.com/luvky/milog-backend/internal/models"
	"google.golang.org/api/option"
)

type NutritionEstimate struct {
	FoodName    string `json:"food_name"`
	PortionDesc string `json:"portion_desc"`
	Nutrition   struct {
		Calories float64 `json:"calories"`
		Protein  float64 `json:"protein"`
		Carbs    float64 `json:"carbs"`
		Fat      float64 `json:"fat"`
	} `json:"nutrition"`
	Confidence string `json:"confidence"`
	IsFood     bool   `json:"is_food_or_drink"`
}

// apiSlot holds a single Gemini client/model pair for one API key.
type apiSlot struct {
	client *genai.Client
	model  *genai.GenerativeModel
}

type GeminiService struct {
	slots     []apiSlot
	current   atomic.Uint64
	modelName string
	mu        sync.Mutex // protects nothing critical, but useful for future extension
}

func NewGeminiService(cfg *config.Config) *GeminiService {
	keys := cfg.GeminiAPIKeys
	if len(keys) == 0 {
		log.Fatalf("No Gemini API keys configured")
	}

	slots := make([]apiSlot, 0, len(keys))
	ctx := context.Background()

	for i, key := range keys {
		client, err := genai.NewClient(ctx, option.WithAPIKey(key))
		if err != nil {
			log.Printf("⚠️  Failed to create Gemini client for key #%d: %v", i+1, err)
			continue
		}
		model := client.GenerativeModel(cfg.GeminiModel)
		model.ResponseMIMEType = "application/json"
		slots = append(slots, apiSlot{client: client, model: model})
	}

	if len(slots) == 0 {
		log.Fatalf("All Gemini API keys failed to initialize")
	}

	log.Printf("🔑 Gemini key pool ready: %d active key(s)", len(slots))

	return &GeminiService{
		slots:     slots,
		modelName: cfg.GeminiModel,
	}
}

// getSlot returns the current slot (round-robin).
func (s *GeminiService) getSlot() *apiSlot {
	idx := s.current.Load() % uint64(len(s.slots))
	return &s.slots[idx]
}

// rotateKey advances the round-robin to the next key.
func (s *GeminiService) rotateKey() {
	next := s.current.Add(1)
	idx := next % uint64(len(s.slots))
	log.Printf("🔄 Rotated to API key #%d / %d", idx+1, len(s.slots))
}

// isRetryable checks if an error should trigger a key rotation.
func isRetryable(err error) bool {
	if err == nil {
		return false
	}
	msg := strings.ToLower(err.Error())
	// Rate limits/Quota
	if strings.Contains(msg, "429") || strings.Contains(msg, "quota") || strings.Contains(msg, "resource_exhausted") {
		return true
	}
	// Invalid/Expired keys
	if strings.Contains(msg, "400") && (strings.Contains(msg, "api key not valid") || strings.Contains(msg, "invalid")) {
		return true
	}
	return false
}

// generateWithRetry tries the current key, and on a 429 rotates through all
// remaining keys before giving up. The caller passes a function that uses
// the provided model to make the actual API call.
func (s *GeminiService) generateWithRetry(ctx context.Context, fn func(model *genai.GenerativeModel) (*genai.GenerateContentResponse, error)) (*genai.GenerateContentResponse, error) {
	attempts := len(s.slots)
	var lastErr error

	for i := 0; i < attempts; i++ {
		slot := s.getSlot()
		resp, err := fn(slot.model)
		if err == nil {
			return resp, nil
		}
		lastErr = err

		if isRetryable(err) {
			log.Printf("⚡ Key #%d error, rotating...", (s.current.Load()%uint64(len(s.slots)))+1)
			s.rotateKey()
			continue
		}

		// Non-429 error — don't retry
		return nil, err
	}

	return nil, fmt.Errorf("all %d API keys exhausted: %v", attempts, lastErr)
}

// getInsightModel creates a text/plain model from the current slot's client.
func (s *GeminiService) getInsightModel() *genai.GenerativeModel {
	slot := s.getSlot()
	m := slot.client.GenerativeModel(s.modelName)
	m.ResponseMIMEType = "text/plain"
	return m
}

func (s *GeminiService) AnalyzeFood(ctx context.Context, imageBytes []byte, mimeType string) (*NutritionEstimate, error) {
	prompt := `Analyze this food image and provide nutritional estimates.
Return a JSON object with this exact structure:
{
  "food_name": "Name of the food/meal",
  "portion_desc": "Description of the portion size (e.g., '1 plate', '1 bowl', '250g')",
  "nutrition": {
    "calories": number,
    "protein": number,
    "carbs": number,
    "fat": number
  },
  "confidence": "high" | "medium" | "low",
  "is_food_or_drink": boolean
}
IMPORTANT: If the image DOES NOT contain food or drink (e.g. it's a person, a car, a building), set "is_food_or_drink" to false.`

	img := genai.Blob{MIMEType: mimeType, Data: imageBytes}

	resp, err := s.generateWithRetry(ctx, func(model *genai.GenerativeModel) (*genai.GenerateContentResponse, error) {
		return model.GenerateContent(ctx, genai.Text(prompt), img)
	})
	if err != nil {
		log.Printf("Gemini AnalyzeFood Error: %v", err)
		return nil, fmt.Errorf("failed to generate content: %v", err)
	}

	return s.parseResponse(resp)
}

func (s *GeminiService) AnalyzeFoodByText(ctx context.Context, foodName string) (*NutritionEstimate, error) {
	prompt := fmt.Sprintf(`Provide nutritional estimates for this specific meal description: "%s".
Return a JSON object with this exact structure:
{
  "food_name": "Name of the food/meal",
  "portion_desc": "Description of the portion size",
  "nutrition": {
    "calories": number,
    "protein": number,
    "carbs": number,
    "fat": number
  },
  "confidence": "high",
  "is_food_or_drink": boolean
}`, foodName)

	resp, err := s.generateWithRetry(ctx, func(model *genai.GenerativeModel) (*genai.GenerateContentResponse, error) {
		return model.GenerateContent(ctx, genai.Text(prompt))
	})
	if err != nil {
		log.Printf("Gemini AnalyzeFoodByText Error: %v", err)
		return nil, fmt.Errorf("failed to generate content from text: %v", err)
	}

	return s.parseResponse(resp)
}

func (s *GeminiService) GenerateMealInsight(ctx context.Context, foodName string, calories, protein, carbs, fat float64) (string, error) {
	prompt := fmt.Sprintf(`You are a balanced, professional nutritionist. Analyze this meal based ONLY on the data below.

Food: %s
Calories: %.0f kcal | Protein: %.1fg | Carbs: %.1fg | Fat: %.1fg

RULES:
- Write EXACTLY 1 sentence, max 25 words
- You MUST include actual numbers from the data (e.g. "%dg protein", "%d kcal")
- Be BALANCED: mention what's good AND what could be better
- If the meal is genuinely healthy, praise it with data
- If the meal has issues, note them honestly but also acknowledge any positives
- For processed/instant food: mention both the convenience and the nutritional downsides

EXAMPLES for different foods:
Healthy: "Great balance with %.1fg protein and only %.0f kcal — solid for muscle recovery and weight control."
Mixed: "Decent %.1fg protein, but %.1fg carbs is high — add vegetables to improve fiber and micronutrients."
Unhealthy: "%.1fg carbs with only %.1fg protein makes this carb-heavy — consider adding an egg for better balance."

Write your balanced 1 sentence:`, foodName, calories, protein, carbs, fat,
		protein, calories,
		protein, calories,
		protein, carbs,
		carbs, protein)

	// For insight we need text/plain, so we try each slot manually
	attempts := len(s.slots)
	var lastErr error

	for i := 0; i < attempts; i++ {
		insightModel := s.getInsightModel()
		resp, err := insightModel.GenerateContent(ctx, genai.Text(prompt))
		if err != nil {
			lastErr = err
			if isRetryable(err) {
				log.Printf("⚡ Insight key error, rotating...")
				s.rotateKey()
				continue
			}
			log.Printf("Gemini GenerateMealInsight Error: %v", err)
			return "", err
		}

		if len(resp.Candidates) == 0 || resp.Candidates[0].Content == nil {
			return "Great choices! Keep optimizing your nutritional performance.", nil
		}

		var output string
		for _, part := range resp.Candidates[0].Content.Parts {
			if text, ok := part.(genai.Text); ok {
				output += string(text)
			}
		}

		if output == "" {
			return "Great choices! Keep optimizing your nutritional performance.", nil
		}

		return strings.TrimSpace(output), nil
	}

	return "", fmt.Errorf("all %d API keys exhausted for insight: %v", attempts, lastErr)
}

func (s *GeminiService) GenerateDashboardInsight(ctx context.Context, userName string, yesterdayTotals models.Nutrition, todayTotals models.Nutrition, todayLogs []models.FoodLog) (string, error) {
	var logsSummary string
	for _, log := range todayLogs {
		logsSummary += fmt.Sprintf("- %s (%d kcal)\n", log.FoodName, log.Calories)
	}

	prompt := fmt.Sprintf(`DATA:
Yesterday total: %.0f kcal, %.1fg protein, %.1fg carbs, %.1fg fat
Today so far: %.0f kcal, %.1fg protein, %.1fg carbs, %.1fg fat

RULES:
- Write EXACTLY 1-2 sentences, maximum 25 words total
- You MUST include actual numbers from the data (e.g. "420 kcal today vs 1800 yesterday")
- Compare today vs yesterday with numbers, then give 1 actionable food suggestion
- No metaphors, no greetings, no academic language, no filler

EXAMPLES of good output:
"At 420 kcal vs yesterday's 1800 — you're low. Add a protein-rich dinner around 500 kcal."
"Today's 35g protein matches yesterday's 38g. Keep it up, aim for more fiber tonight."
"1200 kcal already vs 900 yesterday — you're ahead. Go lighter with salad for dinner."

Now write your summary:`, yesterdayTotals.Calories, yesterdayTotals.Protein, yesterdayTotals.Carbs, yesterdayTotals.Fat,
		todayTotals.Calories, todayTotals.Protein, todayTotals.Carbs, todayTotals.Fat)

	// Dashboard insight uses text/plain
	attempts := len(s.slots)
	var lastErr error

	for i := 0; i < attempts; i++ {
		insightModel := s.getInsightModel()
		resp, err := insightModel.GenerateContent(ctx, genai.Text(prompt))
		if err != nil {
			lastErr = err
			if isRetryable(err) {
				log.Printf("⚡ Dashboard insight key error, rotating...")
				s.rotateKey()
				continue
			}
			log.Printf("GEMINI DASHBOARD INSIGHT ERROR: %v", err)
			return "", err
		}

		if len(resp.Candidates) == 0 || resp.Candidates[0].Content == nil {
			return "Data synthesis complete. Your performance protocol is within optimal parameters.", nil
		}

		var output string
		for _, part := range resp.Candidates[0].Content.Parts {
			if text, ok := part.(genai.Text); ok {
				output += string(text)
			}
		}

		return strings.TrimSpace(output), nil
	}

	return "", fmt.Errorf("all %d API keys exhausted for dashboard insight: %v", attempts, lastErr)
}

func (s *GeminiService) parseResponse(resp *genai.GenerateContentResponse) (*NutritionEstimate, error) {
	if len(resp.Candidates) == 0 || resp.Candidates[0].Content == nil {
		return nil, fmt.Errorf("empty response from Gemini")
	}

	var rawBody string
	for _, part := range resp.Candidates[0].Content.Parts {
		if text, ok := part.(genai.Text); ok {
			rawBody += string(text)
		}
	}

	log.Printf("Gemini Raw Response: %s", rawBody)

	// Clean JSON markdown if model still provides it despite MIME type
	cleanJSON := strings.TrimSpace(rawBody)
	cleanJSON = strings.TrimPrefix(cleanJSON, "```json")
	cleanJSON = strings.TrimPrefix(cleanJSON, "```")
	cleanJSON = strings.TrimSuffix(cleanJSON, "```")
	cleanJSON = strings.TrimSpace(cleanJSON)

	var est NutritionEstimate
	if err := json.Unmarshal([]byte(cleanJSON), &est); err != nil {
		return nil, fmt.Errorf("failed to parse JSON candidate: %s, error: %v", cleanJSON, err)
	}

	return &est, nil
}
