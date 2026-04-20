-- 미션 페이지 검증 설정 (정답 패턴)
-- verification_type: "exact_text" | "image_match" | "url_pattern"
-- verification_config_json: 타입별 설정 JSON
--   exact_text: { answers: string[], caseInsensitive?: boolean, trim?: boolean }
--   image_match: { referenceImageUrl?: string, threshold?: number }
--   url_pattern: { regex: string, flags?: string }

ALTER TABLE mission_pages ADD COLUMN verification_type TEXT
    CHECK (verification_type IN ('exact_text', 'image_match', 'url_pattern') OR verification_type IS NULL);
ALTER TABLE mission_pages ADD COLUMN verification_config_json TEXT;
