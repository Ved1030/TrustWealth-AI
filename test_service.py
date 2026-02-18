from backend.services.recommendation_service import RecommendationService

service = RecommendationService()

result = service.recommend("RELIANCE.NS")

print(result)
