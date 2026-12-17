import { beforeEach, describe, expect, it } from '@jest/globals';
import { AppController } from './app.controller.js';

describe('Health check', () => {
  let appController: AppController;

  beforeEach(() => {
    appController = new AppController();
  });

  it('answers "ok"', () => {
    expect(appController.health()).toBe('ok');
  });
});
