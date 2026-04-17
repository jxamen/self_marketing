-- 기존 channel 값 → 새 값 매핑
UPDATE experience_campaigns SET channel = 'naver_blog'  WHERE channel = 'blog';
UPDATE experience_campaigns SET channel = 'shorts'      WHERE channel = 'reels';
UPDATE experience_campaigns SET channel = NULL           WHERE channel = 'other';
-- instagram, shorts, smartstore는 그대로
