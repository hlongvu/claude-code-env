#!/usr/bin/env node

import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';
import baseConfig from './base.json';

const SETTINGS_PATH = path.join(os.homedir(), '.claude', 'settings.json');
const API_TIMEOUT_MS = '3000000';

interface ProviderConfig {
  [key: string]: string | { MODEL: string; SMALL_FAST_MODEL: string };
}

interface BaseConfig {
  [provider: string]: ProviderConfig;
}

function readSettings(): any {
  try {
    if (!fs.existsSync(SETTINGS_PATH)) {
      const claudeDir = path.dirname(SETTINGS_PATH);
      if (!fs.existsSync(claudeDir)) {
        fs.mkdirSync(claudeDir, { recursive: true });
      }
      return {};
    }
    const content = fs.readFileSync(SETTINGS_PATH, 'utf-8');
    return JSON.parse(content);
  } catch (error) {
    console.error('Error reading settings.json:', error);
    return {};
  }
}

function writeSettings(settings: any): void {
  try {
    const claudeDir = path.dirname(SETTINGS_PATH);
    if (!fs.existsSync(claudeDir)) {
      fs.mkdirSync(claudeDir, { recursive: true });
    }
    fs.writeFileSync(SETTINGS_PATH, JSON.stringify(settings, null, 2), 'utf-8');
    console.log(`✅ Settings updated at ${SETTINGS_PATH}`);
  } catch (error) {
    console.error('Error writing settings.json:', error);
    process.exit(1);
  }
}

function clearEnv(): void {
  const settings = readSettings();
  settings.env = {};
  writeSettings(settings);
  console.log('✅ Environment variables cleared. You can now launch Claude Code.');
}

function getConfigValue(envKey: string, fallbackValue: string): string {
  // First try to read from process.env
  const envValue = process.env[envKey];
  if (envValue && envValue.trim() !== '') {
    return envValue;
  }
  // Fall back to base.json value
  return fallbackValue;
}

function switchProvider(provider: string, ppModel?: string): void {
  const settings = readSettings();
  const config = (baseConfig as BaseConfig)[provider.toUpperCase()];

  if (!config) {
    console.error(`❌ Unknown provider: ${provider}`);
    console.log('Available providers: deepseek, kimi, longcat, minimax, glm, qwen');
    console.log('Usage: ccm pp <provider> - for PPINFRA providers');
    process.exit(1);
  }

  // Initialize env if it doesn't exist
  if (!settings.env) {
    settings.env = {};
  }

  // Convert provider config to ANTHROPIC env vars
  const env: { [key: string]: string } = {
    API_TIMEOUT_MS
  };

  // Check if this is a PPINFRA request
  if (ppModel) {
    const ppConfig = (baseConfig as BaseConfig).PPINFRA;
    const modelConfig = ppConfig[ppModel.toUpperCase()] as { MODEL: string; SMALL_FAST_MODEL: string };

    if (!modelConfig) {
      console.error(`❌ Unknown PPINFRA model: ${ppModel}`);
      console.log('Available PPINFRA models: deepseek, glm, kimi, qwen, minimax');
      process.exit(1);
    }

    // Read from process.env first, then fall back to base.json
    env.ANTHROPIC_BASE_URL = getConfigValue('PPINFRA_BASE_URL', ppConfig.PPINFRA_BASE_URL as string);
    env.ANTHROPIC_AUTH_TOKEN = getConfigValue('PPINFRA_AUTH_TOKEN', ppConfig.PPINFRA_AUTH_TOKEN as string);
    env.ANTHROPIC_MODEL = getConfigValue(`PPINFRA_${ppModel.toUpperCase()}_MODEL`, modelConfig.MODEL);
    env.ANTHROPIC_SMALL_FAST_MODEL = getConfigValue(`PPINFRA_${ppModel.toUpperCase()}_SMALL_FAST_MODEL`, modelConfig.SMALL_FAST_MODEL);

    console.log(`🔄 Switching to PPINFRA ${ppModel.toUpperCase()}...`);
  } else {
    // Regular provider
    for (const [key, value] of Object.entries(config)) {
      if (typeof value === 'string') {
        // Read from process.env first, then fall back to base.json
        const configValue = getConfigValue(key, value);

        // Replace provider-specific prefix with ANTHROPIC
        const envKey = key.replace(provider.toUpperCase() + '_', 'ANTHROPIC_');
        env[envKey] = configValue;
      }
    }
    console.log(`🔄 Switching to ${provider.toUpperCase()}...`);
  }

  settings.env = env;
  writeSettings(settings);

  console.log('');
  console.log('Environment variables set:');
  for (const [key, value] of Object.entries(env)) {
    // Mask the auth token for security
    if (key.includes('TOKEN') || key.includes('KEY')) {
      console.log(`  ${key}: ${value.substring(0, 10)}...`);
    } else {
      console.log(`  ${key}: ${value}`);
    }
  }
  console.log('');
  console.log('✅ Configuration updated! You can now launch Claude Code.');
}

function showHelp(): void {
  console.log(`
Claude Code Manager (ccm) - Switch AI providers for Claude Code

Usage:
  ccm <provider>         Switch to a provider
  ccm pp <provider>      Switch to PPINFRA provider
  ccm clear             Clear env variables
  ccm help              Show this help

Available Providers:
  deepseek              DeepSeek AI
  glm                   GLM-4.6
  kimi                  Moonshot Kimi
  qwen                  Alibaba Qwen
  minimax               MiniMax
  longcat               LongCat

PPINFRA Providers:
  ccm pp deepseek       PPINFRA DeepSeek
  ccm pp glm            PPINFRA GLM
  ccm pp kimi           PPINFRA Kimi
  ccm pp qwen           PPINFRA Qwen
  ccm pp minimax        PPINFRA MiniMax

Examples:
  ccm deepseek          # Switch to DeepSeek
  ccm glm               # Switch to GLM-4.6
  ccm pp kimi           # Switch to PPINFRA Kimi
  ccm clear             # Clear configuration

Note: Update your API tokens in ${path.join(__dirname, 'base.json')}
`);
}

function main(): void {
  const args = process.argv.slice(2);

  if (args.length === 0 || args[0] === 'help' || args[0] === '--help' || args[0] === '-h') {
    showHelp();
    return;
  }

  const command = args[0].toLowerCase();

  if (command === 'clear') {
    clearEnv();
    return;
  }

  if (command === 'pp') {
    if (args.length < 2) {
      console.error('❌ PPINFRA provider not specified');
      console.log('Usage: ccm pp <provider>');
      console.log('Available: deepseek, glm, kimi, qwen, minimax');
      process.exit(1);
    }
    switchProvider('ppinfra', args[1]);
    return;
  }

  // Regular provider switch
  switchProvider(command);
}

main();
