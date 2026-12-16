import { beforeEach, describe, expect, it } from '@jest/globals';
import { AppController } from './app.controller.js';

describe('AppController', () => {
  let appController: AppController;

  beforeEach(() => {
    appController = new AppController();
  });

  it('/health', () => {
    expect(appController.health()).toBe('ok');
  });
});
