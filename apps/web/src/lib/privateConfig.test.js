import { afterEach, describe, expect, it } from 'vitest';
import { getGoals, getPrivateConfig, privateNumber, profileShare, setPrivateConfig } from './privateConfig.js';
import { DEMO_PRIVATE_CONFIG, enterDemo, exitDemo } from './demoMode.js';

afterEach(() => { exitDemo(); setPrivateConfig(null); });

describe('private config', () => {
  it('has neutral values until the API sends the settings', () => {
    expect(profileShare('primary')).toBe(0.5);
    expect(privateNumber('travelMonthlySaving', 0)).toBe(0);
    expect(getGoals()).toEqual({});
  });
  it('uses the values received from the API', () => {
    setPrivateConfig({ sharedShares: { primary: 0.7, secondary: 0.3 }, travelMonthlySaving: 100, goals: { liquidTarget: 10 } });
    expect(profileShare('primary')).toBe(0.7);
    expect(profileShare('secondary')).toBe(0.3);
    expect(privateNumber('travelMonthlySaving')).toBe(100);
    expect(getGoals().liquidTarget).toBe(10);
  });
  it('never shows real values in the demo', () => {
    setPrivateConfig({ goals: { liquidTarget: 10 } });
    enterDemo();
    expect(getPrivateConfig()).toBe(DEMO_PRIVATE_CONFIG);
  });
});
