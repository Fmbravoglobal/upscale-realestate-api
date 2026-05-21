# ─────────────────────────────────────────────────────────────
# UpScale RealEstate - AWS Infrastructure
# Terraform >= 1.5 | AWS Provider ~> 5.0
# ─────────────────────────────────────────────────────────────

terraform {
  required_version = ">= 1.5.0"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
  }

  # Remote state — use S3 backend in production
  backend "s3" {
    bucket         = "upscale-realestate-terraform-state"
    key            = "infra/terraform.tfstate"
    region         = "us-east-1"
    encrypt        = true
    dynamodb_table = "upscale-terraform-lock"
  }
}

provider "aws" {
  region = var.aws_region

  default_tags {
    tags = {
      Project     = "upscale-realestate"
      Environment = var.environment
      ManagedBy   = "terraform"
      Owner       = "Fmbravoglobal"
    }
  }
}

# ─── VPC ──────────────────────────────────────────────────────
module "vpc" {
  source = "../../modules/vpc"

  project_name       = var.project_name
  environment        = var.environment
  vpc_cidr           = var.vpc_cidr
  availability_zones = var.availability_zones
  public_subnets     = var.public_subnets
  private_subnets    = var.private_subnets
}

# ─── EC2 (API Server) ─────────────────────────────────────────
module "ec2" {
  source = "../../modules/ec2"

  project_name      = var.project_name
  environment       = var.environment
  vpc_id            = module.vpc.vpc_id
  public_subnet_ids = module.vpc.public_subnet_ids
  instance_type     = var.ec2_instance_type
  key_name          = var.ec2_key_name
  ami_id            = var.ec2_ami_id
}

# ─── RDS (PostgreSQL) ─────────────────────────────────────────
module "rds" {
  source = "../../modules/rds"

  project_name       = var.project_name
  environment        = var.environment
  vpc_id             = module.vpc.vpc_id
  private_subnet_ids = module.vpc.private_subnet_ids
  ec2_sg_id          = module.ec2.security_group_id
  db_name            = var.db_name
  db_username        = var.db_username
  db_password        = var.db_password
  db_instance_class  = var.db_instance_class
}

# ─── S3 (Assets) ──────────────────────────────────────────────
module "s3" {
  source = "../../modules/s3"

  project_name = var.project_name
  environment  = var.environment
  bucket_name  = var.s3_bucket_name
}

# ─── Outputs ──────────────────────────────────────────────────
output "api_public_ip" {
  description = "Public IP of the EC2 API server"
  value       = module.ec2.public_ip
}

output "rds_endpoint" {
  description = "RDS PostgreSQL endpoint"
  value       = module.rds.endpoint
  sensitive   = true
}

output "s3_bucket_name" {
  description = "S3 assets bucket name"
  value       = module.s3.bucket_name
}
