INSERT INTO media_sources (name, code, adapter_type, api_endpoint, api_key, unit_price, commission_rate, fetch_interval, status, kill_switch, health_status) VALUES
('네이버 플레이스', 'naver_place', 'PULL', 'https://api.naver.com/place/v1', 'naver_api_key_001', 2000, 10, 300, 'active', 0, 'healthy'),
('인스타그램 부스트', 'insta_boost', 'PUSH', NULL, 'insta_api_key_001', 3000, 15, 600, 'active', 0, 'healthy'),
('블로그 리뷰 매체', 'blog_review', 'HYBRID', 'https://api.blogreview.kr/v2', 'blog_api_key_001', 5000, 12, 300, 'active', 0, 'unknown'),
('쇼핑 트래픽', 'shopping_traffic', 'PULL', 'https://api.shoptraffic.co.kr/v1', 'shop_api_key_001', 1500, 8, 180, 'inactive', 0, 'unknown'),
('테스트 매체 (정지)', 'test_suspended', 'PULL', NULL, NULL, 1000, 5, 300, 'suspended', 1, 'unhealthy');
