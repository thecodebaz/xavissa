CREATE TABLE "agents" (
	"id" uuid PRIMARY KEY NOT NULL,
	"code" varchar(64) NOT NULL,
	"name" varchar(160) NOT NULL,
	"type" varchar(32) NOT NULL,
	"status" varchar(24) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "agents_code_unique" UNIQUE("code")
);
--> statement-breakpoint
CREATE TABLE "license_packages" (
	"id" uuid PRIMARY KEY NOT NULL,
	"code" varchar(64) NOT NULL,
	"name" varchar(160) NOT NULL,
	"business_types" jsonb NOT NULL,
	"max_users" integer NOT NULL,
	"max_branches" integer NOT NULL,
	"max_devices" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "license_packages_code_unique" UNIQUE("code")
);
--> statement-breakpoint
CREATE TABLE "licenses" (
	"id" uuid PRIMARY KEY NOT NULL,
	"key" varchar(128) NOT NULL,
	"package_id" uuid NOT NULL,
	"status" varchar(24) NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "licenses_key_unique" UNIQUE("key")
);
--> statement-breakpoint
ALTER TABLE "licenses" ADD CONSTRAINT "licenses_package_id_license_packages_id_fk" FOREIGN KEY ("package_id") REFERENCES "public"."license_packages"("id") ON DELETE no action ON UPDATE no action;