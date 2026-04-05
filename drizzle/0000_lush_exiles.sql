CREATE TABLE "link_clicks" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"block_id" text NOT NULL,
	"clicked_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "organisations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"username" text NOT NULL,
	"display_name" text NOT NULL,
	"description" text,
	"avatar" text,
	"banner" text,
	"website" text,
	"owner_id" uuid NOT NULL,
	"members" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"github_repos" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"npm_pins" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"ui_config" jsonb DEFAULT '{"ui_mode":"stack","theme":"#00ff80","layout":[]}'::jsonb NOT NULL,
	"profile_views" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "organisations_username_unique" UNIQUE("username")
);
--> statement-breakpoint
CREATE TABLE "profile_likes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"profile_user_id" uuid NOT NULL,
	"liker_user_id" uuid NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sessions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"token" text NOT NULL,
	"expires_at" timestamp NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "sessions_token_unique" UNIQUE("token")
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"username" text NOT NULL,
	"github_id" text NOT NULL,
	"github_username" text NOT NULL,
	"github_access_token" text NOT NULL,
	"name" text NOT NULL,
	"email" text,
	"is_premium" boolean DEFAULT false NOT NULL,
	"premium_expires_at" timestamp,
	"wakatime_api_key" text,
	"devto_username" text,
	"hashnode_username" text,
	"npm_pins" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"profile_config" jsonb DEFAULT '{"name":"","bio":"","avatar":null,"banner":null,"frame":null,"tags":[],"theme":{"primary":"#00ff80","mode":"dark"}}'::jsonb NOT NULL,
	"layout_config" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"ui_config" jsonb DEFAULT '{"ui_mode":"stack","theme":"#00ff80","layout":[]}'::jsonb NOT NULL,
	"profile_views" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "users_username_unique" UNIQUE("username"),
	CONSTRAINT "users_github_id_unique" UNIQUE("github_id")
);
--> statement-breakpoint
ALTER TABLE "link_clicks" ADD CONSTRAINT "link_clicks_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "organisations" ADD CONSTRAINT "organisations_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "profile_likes" ADD CONSTRAINT "profile_likes_profile_user_id_users_id_fk" FOREIGN KEY ("profile_user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "profile_likes" ADD CONSTRAINT "profile_likes_liker_user_id_users_id_fk" FOREIGN KEY ("liker_user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;