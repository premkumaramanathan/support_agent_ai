import { initializeApp, getApps, getApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import fs from 'fs';

let app;
if (getApps().length === 0) {
  let projectId = 'inspired-bastion-hn50x';
  try {
    const configPath = './firebase-applet-config.json';
    if (fs.existsSync(configPath)) {
      const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
      if (config.projectId) {
        projectId = config.projectId;
      }
    }
  } catch (err) {
    console.error("Error reading firebase-applet-config.json in admin:", err);
  }
  
  app = initializeApp({
    projectId: projectId,
  });
} else {
  app = getApp();
}

export const adminAuth = getAuth(app);
