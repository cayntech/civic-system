#!/bin/sh

echo "🚀 Starting SOM Backend Application..."

# Wait for database to be ready (optional - you can add this if needed)
# echo "⏳ Waiting for database connection..."
# sleep 5

# echo "🌱 Starting database seeding..."
# node dist/database/seeders/seed.js

# if [ $? -eq 0 ]; then
#     echo "✅ Seeding completed successfully"
# else
#     echo "❌ Seeding failed, but continuing with application startup..."
# fi

echo "🚀 Starting NestJS application..."
node dist/main
