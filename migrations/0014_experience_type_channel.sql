-- experience_campaigns.channel 컬럼 추가
ALTER TABLE experience_campaigns ADD COLUMN channel TEXT;

-- 기존 8가지 type → 새 3가지 + channel 매핑
UPDATE experience_campaigns SET channel = 'blog'       WHERE type IN ('SERVICE_BLOG', 'PRODUCT_BLOG');
UPDATE experience_campaigns SET channel = 'instagram'  WHERE type IN ('SERVICE_INSTA', 'PRODUCT_INSTA');
UPDATE experience_campaigns SET channel = 'reels'      WHERE type IN ('SERVICE_REELS', 'PRODUCT_REELS');
UPDATE experience_campaigns SET channel = 'shorts'     WHERE type IN ('SERVICE_SHORTS', 'PRODUCT_SHORTS');

UPDATE experience_campaigns SET type = 'VISIT'         WHERE type LIKE 'SERVICE_%';
UPDATE experience_campaigns SET type = 'PRODUCT'       WHERE type LIKE 'PRODUCT_%';
