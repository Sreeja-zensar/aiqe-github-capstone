import fs from 'node:fs';
import path from 'node:path';
import type { Page, TestInfo } from '@playwright/test';
import { env } from '../../config/env';
import { DataUtil } from './DataUtil';

const SCREENSHOT_DIR = path.join(env.projectRoot, 'screenshots');

export class ScreenshotUtil {
  /** <sanitized-test-title>_<step>_<timestamp>.png */
  static buildFileName(testTitle: string, step: string): string {
    return `${DataUtil.sanitize(testTitle, 60)}_${DataUtil.sanitize(step, 30)}_${DataUtil.timestampSuffix()}.png`;
  }

  static buildPath(fileName: string): string {
    fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
    return path.join(SCREENSHOT_DIR, fileName);
  }

  /**
   * Captures an evidence screenshot, saves it under /screenshots and attaches
   * it to the Playwright HTML report for the current test.
   */
  static async capture(page: Page, testInfo: TestInfo, step: string): Promise<string> {
    const filePath = ScreenshotUtil.buildPath(ScreenshotUtil.buildFileName(testInfo.title, step));
    await page.screenshot({ path: filePath, fullPage: false });
    await testInfo.attach(`screenshot-${step}`, { path: filePath, contentType: 'image/png' });
    return filePath;
  }
}
