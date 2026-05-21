# GitHub Secrets Setup Guide — UpScale RealEstate

Go to: GitHub Repo → Settings → Secrets and variables → Actions → New repository secret

## Required Secrets

| Secret Name | Description | Example |
|---|---|---|
| `AWS_ACCESS_KEY_ID` | IAM user access key for CI/CD | `AKIAIOSFODNN7EXAMPLE` |
| `AWS_SECRET_ACCESS_KEY` | IAM user secret key | `wJalrXUtnFEMI/K7MDENG/...` |
| `EC2_HOST` | Public IP of your EC2 instance | `54.123.45.67` |
| `EC2_SSH_KEY` | Private key for EC2 SSH access | (full PEM content) |
| `JWT_SECRET` | JWT signing secret (min 32 chars) | `your-32+-char-random-string` |
| `JWT_REFRESH_SECRET` | Refresh token secret | `another-32+-char-random-string` |
| `DB_HOST` | RDS endpoint | `upscale.xxxx.us-east-1.rds.amazonaws.com` |
| `DB_NAME` | Database name | `upscale_realestate` |
| `DB_USER` | DB master username | `dbadmin` |
| `DB_PASSWORD` | DB master password | `your-secure-db-password` |

## Minimum IAM Policy for CI/CD User

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "ecr:GetAuthorizationToken",
        "ecr:BatchCheckLayerAvailability",
        "ecr:GetDownloadUrlForLayer",
        "ecr:BatchGetImage",
        "ecr:PutImage",
        "ecr:InitiateLayerUpload",
        "ecr:UploadLayerPart",
        "ecr:CompleteLayerUpload"
      ],
      "Resource": "*"
    }
  ]
}
```

## Creating ECR Repository

```bash
aws ecr create-repository \
  --repository-name upscale-realestate-api \
  --image-scanning-configuration scanOnPush=true \
  --encryption-configuration encryptionType=AES256 \
  --region us-east-1
```

## Generating a Secure JWT Secret

```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```
