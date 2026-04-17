-- 체험단 피처 제거: 관련 테이블 삭제
-- reviewer_profiles / reviewer_points_ledger 는 향후 리워드 시스템에서 재사용 예정이므로 보존
DROP TABLE IF EXISTS experience_messages;
DROP TABLE IF EXISTS experience_applications;
DROP TABLE IF EXISTS experience_campaign_images;
DROP TABLE IF EXISTS experience_campaigns;
