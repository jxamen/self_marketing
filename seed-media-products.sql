-- 매체 오퍼월 설정
UPDATE media_sources SET offerwall = 1 WHERE code IN ('naver_place', 'insta_boost', 'blog_review');

-- 그레비티랩스 (id=1) 상품 설정
INSERT INTO media_product_settings (media_id, product_type_code, api_enabled, sort_method, daily_max_participation, rejoin_limit_days, unit_price) VALUES
(1, 'REWARD', 1, 'sequential', 1, 2, 15),
(1, 'EXPERIENCE', 1, 'sequential', 1, 30, 25),
(1, 'SNS', 1, 'sequential', 3, 2, 15);

-- 인스타그램 부스트 (id=2) 상품 설정
INSERT INTO media_product_settings (media_id, product_type_code, api_enabled, sort_method, daily_max_participation, rejoin_limit_days, unit_price) VALUES
(2, 'REWARD', 1, 'sequential', 2, 2, 16),
(2, 'EXPERIENCE', 1, 'random', 5, 30, 32),
(2, 'SNS', 1, 'random', 5, 1, 16);

-- 블로그 리뷰 (id=3) 상품 설정
INSERT INTO media_product_settings (media_id, product_type_code, api_enabled, sort_method, daily_max_participation, rejoin_limit_days, unit_price) VALUES
(3, 'REWARD', 1, 'place_sort', 5, 0, 19),
(3, 'EXPERIENCE', 1, 'place_sort', 5, 0, 28),
(3, 'SNS', 1, 'place_sort', 5, 0, 20);

-- 토스 (id 확인 필요, 보통 4)
INSERT INTO media_product_settings (media_id, product_type_code, api_enabled, sort_method, daily_max_participation, rejoin_limit_days, unit_price) VALUES
(4, 'REWARD', 0, 'place_sort', 5, 1, 35),
(4, 'EXPERIENCE', 0, 'place_sort', 5, 14, 55),
(4, 'SNS', 0, 'place_sort', 5, 1, 30);
