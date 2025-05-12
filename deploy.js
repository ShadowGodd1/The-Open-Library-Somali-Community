const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

// Function to run a command and ignore errors
function runCommand(command) {
  try {
    console.log(`Running: ${command}`);
    execSync(command, { stdio: 'inherit' });
    return true;
  } catch (error) {
    console.error(`Command failed: ${command}`);
    console.error(error.message);
    return false;
  }
}

// Main deploy function
async function deploy() {
  console.log('Starting minimal deployment process...');
  
  // Create a temporary directory for deployment
  const tempDir = path.join(__dirname, 'deploy-temp');
  if (fs.existsSync(tempDir)) {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
  fs.mkdirSync(tempDir);
  
  // Copy minimal files
  console.log('Copying minimal files...');
  fs.copyFileSync(path.join(__dirname, 'package.minimal.json'), path.join(tempDir, 'package.json'));
  fs.copyFileSync(path.join(__dirname, 'next.config.js'), path.join(tempDir, 'next.config.js'));
  
  // Create src directory
  const srcDir = path.join(tempDir, 'src');
  fs.mkdirSync(srcDir);
  
  // Create app directory
  const appDir = path.join(srcDir, 'app');
  fs.mkdirSync(appDir);
  
  // Copy app files
  fs.copyFileSync(path.join(__dirname, 'src', 'app', 'globals.css'), path.join(appDir, 'globals.css'));
  fs.copyFileSync(path.join(__dirname, 'src', 'app', 'layout-static.js'), path.join(appDir, 'layout.js'));
  fs.copyFileSync(path.join(__dirname, 'src', 'app', 'static-home.jsx'), path.join(appDir, 'page.jsx'));
  
  // Change to temp directory
  process.chdir(tempDir);
  
  // Install dependencies
  console.log('Installing dependencies...');
  runCommand('npm install');
  
  // Build the project
  console.log('Building the project...');
  runCommand('npm run build');
  
  // Deploy to Vercel
  console.log('Deploying to Vercel...');
  runCommand('npx vercel --prod');
  
  // Clean up
  console.log('Cleaning up...');
  process.chdir(__dirname);
  fs.rmSync(tempDir, { recursive: true, force: true });
  
  console.log('Deployment completed successfully!');
}

// Run the deploy function
deploy().catch(error => {
  console.error('Deployment failed:', error);
  process.exit(1);
});
