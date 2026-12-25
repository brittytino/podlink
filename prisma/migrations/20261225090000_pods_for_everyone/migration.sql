-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('MEMBER', 'ADMIN');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "BadgeType" ADD VALUE 'FIRST_CHECK_IN';
ALTER TYPE "BadgeType" ADD VALUE 'HUNDRED_DAY_STREAK';
ALTER TYPE "BadgeType" ADD VALUE 'COMEBACK';

-- AlterTable
ALTER TABLE "check_ins" ADD COLUMN     "mood" INTEGER,
ADD COLUMN     "note" TEXT,
ADD COLUMN     "restored" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "message_reports" ADD COLUMN     "resolved_at" TIMESTAMP(3),
ADD COLUMN     "resolved_by" TEXT;

-- AlterTable
ALTER TABLE "pod_messages" ADD COLUMN     "is_auto_reply" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "pods" ADD COLUMN     "invite_code" TEXT,
ADD COLUMN     "is_private" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "max_members" INTEGER NOT NULL DEFAULT 6,
ADD COLUMN     "owner_id" TEXT;

-- AlterTable
ALTER TABLE "users" ADD COLUMN     IF NOT EXISTS "email_verified" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "last_reminded_on" TIMESTAMP(3),
ADD COLUMN     "longest_streak" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "password_reset_expiry" TIMESTAMP(3),
ADD COLUMN     "password_reset_hash" TEXT,
ADD COLUMN     "pod_last_read_at" TIMESTAMP(3),
ADD COLUMN     "reminder_hour" INTEGER NOT NULL DEFAULT 20,
ADD COLUMN     "reminders_enabled" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "role" "UserRole" NOT NULL DEFAULT 'MEMBER',
ADD COLUMN     "session_version" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "suspended_at" TIMESTAMP(3),
ADD COLUMN     IF NOT EXISTS "verification_token" TEXT,
ADD COLUMN     IF NOT EXISTS "verification_token_expiry" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "user_blocks" (
    "id" TEXT NOT NULL,
    "blocker_id" TEXT NOT NULL,
    "blocked_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_blocks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "push_subscriptions" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "endpoint" TEXT NOT NULL,
    "p256dh" TEXT NOT NULL,
    "auth" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "push_subscriptions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "rate_limits" (
    "key" TEXT NOT NULL,
    "hits" INTEGER NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "rate_limits_pkey" PRIMARY KEY ("key")
);

-- CreateIndex
CREATE INDEX "rate_limits_expires_at_idx" ON "rate_limits"("expires_at");

-- CreateIndex
CREATE INDEX "user_blocks_blocked_id_idx" ON "user_blocks"("blocked_id");

-- CreateIndex
CREATE UNIQUE INDEX "user_blocks_blocker_id_blocked_id_key" ON "user_blocks"("blocker_id", "blocked_id");

-- CreateIndex
CREATE UNIQUE INDEX "push_subscriptions_endpoint_key" ON "push_subscriptions"("endpoint");

-- CreateIndex
CREATE INDEX "push_subscriptions_user_id_idx" ON "push_subscriptions"("user_id");

-- CreateIndex
CREATE INDEX "achievements_pod_id_idx" ON "achievements"("pod_id");

-- Keep the first of any repeated badge so the unique index can be created
DELETE FROM "achievements" a USING "achievements" b
WHERE a."user_id" = b."user_id" AND a."badge_type" = b."badge_type"
  AND (a."earned_at", a."id") > (b."earned_at", b."id");

-- CreateIndex
CREATE UNIQUE INDEX "achievements_user_id_badge_type_key" ON "achievements"("user_id", "badge_type");

-- CreateIndex
CREATE INDEX "crisis_alerts_pod_id_status_created_at_idx" ON "crisis_alerts"("pod_id", "status", "created_at");

-- CreateIndex
CREATE INDEX "crisis_alerts_user_id_created_at_idx" ON "crisis_alerts"("user_id", "created_at");

-- CreateIndex
CREATE INDEX "crisis_toolkit_items_user_id_order_position_idx" ON "crisis_toolkit_items"("user_id", "order_position");

-- CreateIndex
CREATE INDEX "message_reports_status_created_at_idx" ON "message_reports"("status", "created_at");

-- CreateIndex
CREATE INDEX "pod_messages_pod_id_created_at_idx" ON "pod_messages"("pod_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "pod_messages_alert_id_idx" ON "pod_messages"("alert_id");

-- CreateIndex
CREATE UNIQUE INDEX "pods_invite_code_key" ON "pods"("invite_code");

-- CreateIndex
CREATE INDEX "pods_pod_type_is_private_goal_type_idx" ON "pods"("pod_type", "is_private", "goal_type");

-- CreateIndex
CREATE INDEX "pods_total_streak_idx" ON "pods"("total_streak" DESC);

-- CreateIndex
CREATE INDEX "streak_restores_user_id_created_at_idx" ON "streak_restores"("user_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "users_verification_token_key" ON "users"("verification_token");

-- CreateIndex
CREATE UNIQUE INDEX "users_password_reset_hash_key" ON "users"("password_reset_hash");

-- CreateIndex
CREATE INDEX "users_pod_id_idx" ON "users"("pod_id");

-- AddForeignKey
ALTER TABLE "pods" ADD CONSTRAINT "pods_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Reactions and reports used to store whatever user id the client sent. Drop rows that point at no
-- one so the foreign keys can be added.
DELETE FROM "message_reactions" r WHERE NOT EXISTS (SELECT 1 FROM "users" u WHERE u."id" = r."user_id");
DELETE FROM "message_reports" r WHERE NOT EXISTS (SELECT 1 FROM "users" u WHERE u."id" = r."reported_by");

-- AddForeignKey
ALTER TABLE "message_reactions" ADD CONSTRAINT "message_reactions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "message_reports" ADD CONSTRAINT "message_reports_reported_by_fkey" FOREIGN KEY ("reported_by") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_blocks" ADD CONSTRAINT "user_blocks_blocker_id_fkey" FOREIGN KEY ("blocker_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_blocks" ADD CONSTRAINT "user_blocks_blocked_id_fkey" FOREIGN KEY ("blocked_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "push_subscriptions" ADD CONSTRAINT "push_subscriptions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

