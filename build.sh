#!/bin/bash

# Exit on any error
set -e

echo "🚀 Starting Ashamei Foundation Build Process..."

echo "📦 Installing root dependencies..."
npm install

echo "📦 Installing server dependencies..."
cd server
npm install
echo "🛠️ Building server..."
npm run build
cd ..

echo "📦 Installing client dependencies..."
cd client
npm install
echo "🛠️ Building client..."
npm run build
cd ..

echo "✅ Build completed successfully!"
echo "Server output: server/dist/"
echo "Client output: client/dist/"
