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
  const providerUpper = provider.toUpperCase();
  const config = (baseConfig as BaseConfig)[providerUpper];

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

    console.log(`🔄 Switching to PPINFRA ${ppModel.toUpperCase()}...`);

    // Read from process.env first, then fall back to base.json
    env.ANTHROPIC_BASE_URL = getConfigValue('PPINFRA_BASE_URL', ppConfig.PPINFRA_BASE_URL as string);
    env.ANTHROPIC_AUTH_TOKEN = getConfigValue('PPINFRA_AUTH_TOKEN', ppConfig.PPINFRA_AUTH_TOKEN as string);
    env.ANTHROPIC_MODEL = getConfigValue(`PPINFRA_${ppModel.toUpperCase()}_MODEL`, modelConfig.MODEL);
    env.ANTHROPIC_SMALL_FAST_MODEL = getConfigValue(`PPINFRA_${ppModel.toUpperCase()}_SMALL_FAST_MODEL`, modelConfig.SMALL_FAST_MODEL);
  } else if (config) {
    // Provider exists in base.json
    console.log(`🔄 Switching to ${providerUpper}...`);

    for (const [key, value] of Object.entries(config)) {
      if (typeof value === 'string') {
        // Read from process.env first, then fall back to base.json
        const configValue = getConfigValue(key, value);

        // Replace provider-specific prefix with ANTHROPIC
        const envKey = key.replace(providerUpper + '_', 'ANTHROPIC_');
        env[envKey] = configValue;
      }
    }
  } else {
    // Dynamic provider not in base.json - read from environment variables
    const authToken = process.env[`${providerUpper}_AUTH_TOKEN`];
    const baseUrl = process.env[`${providerUpper}_BASE_URL`];
    const model = process.env[`${providerUpper}_MODEL`];
    const smallFastModel = process.env[`${providerUpper}_SMALL_FAST_MODEL`];

    if (!authToken || !baseUrl) {
      console.error(`❌ Provider '${provider}' not found in base.json`);
      console.error(`Please set environment variables:`);
      console.error(`  ${providerUpper}_AUTH_TOKEN (required)`);
      console.error(`  ${providerUpper}_BASE_URL (required)`);
      console.error(`  ${providerUpper}_MODEL (optional)`);
      console.error(`  ${providerUpper}_SMALL_FAST_MODEL (optional)`);
      console.log('');
      console.log('Available providers in base.json: deepseek, kimi, longcat, minimax, glm, qwen');
      console.log('Usage: ccm pp <provider> - for PPINFRA providers');
      process.exit(1);
    }

    env.ANTHROPIC_AUTH_TOKEN = authToken;
    env.ANTHROPIC_BASE_URL = baseUrl;

    if (model) {
      env.ANTHROPIC_MODEL = model;
    }

    if (smallFastModel) {
      env.ANTHROPIC_SMALL_FAST_MODEL = smallFastModel;
    }

    console.log(`🔄 Switching to ${providerUpper} (dynamic provider from environment)...`);
  }

  // Validate that the auth token is not empty
  const authToken = env.ANTHROPIC_AUTH_TOKEN;
  if (!authToken || authToken.trim() === '') {
    console.error('');
    console.error('❌ Error: Authentication token is empty!');
    console.error('');
    console.error('Please set your auth token using one of these methods:');
    console.error('');

    if (ppModel) {
      // PPINFRA provider
      console.error(`1. Set environment variable:`);
      console.error(`   export PPINFRA_AUTH_TOKEN="your_token_here"`);
      console.error('');
      console.error(`2. Edit base.json and set PPINFRA_AUTH_TOKEN`);
      console.error(`   File location: ${path.join(__dirname, 'base.json')}`);
    } else if (config) {
      // Provider from base.json
      console.error(`1. Set environment variable:`);
      console.error(`   export ${providerUpper}_AUTH_TOKEN="your_token_here"`);
    } else {
      // Dynamic provider
      console.error(`1. Set environment variable:`);
      console.error(`   export ${providerUpper}_AUTH_TOKEN="your_token_here"`);
    }
    console.error('');
    process.exit(1);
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

Dynamic Providers:
  Any provider not in base.json can be used via environment variables:
  PROVIDER_AUTH_TOKEN="token" PROVIDER_BASE_URL="url" ccm provider

Examples:
  ccm deepseek          # Switch to DeepSeek
  ccm glm               # Switch to GLM-4.6
  ccm pp kimi           # Switch to PPINFRA Kimi
  ccm clear             # Clear configuration

  # Dynamic provider (ZAI example)
  ZAI_AUTH_TOKEN="token" ZAI_BASE_URL="https://api.z.ai/api/anthropic" ccm zai

Note: Update your API tokens in ${path.join(__dirname, 'base.json')}
      or use environment variables for dynamic providers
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
