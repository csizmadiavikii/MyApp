import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import { LanguageProvider } from '../src/i18n/I18nContext';
import { ThemeProvider } from '../src/theme/ThemeContext';

export function withProviders(ui, { language = 'hu' } = {}) {
  return (
    <LanguageProvider initialLanguage={language}>
      <ThemeProvider>{ui}</ThemeProvider>
    </LanguageProvider>
  );
}

export async function flush() {
  for (let round = 0; round < 5; round += 1) {
    await ReactTestRenderer.act(async () => {
      for (let tick = 0; tick < 10; tick += 1) await Promise.resolve();
    });
  }
}

export async function renderWithProviders(ui, options) {
  let renderer;
  await ReactTestRenderer.act(async () => {
    renderer = ReactTestRenderer.create(withProviders(ui, options));
  });
  await flush();
  return renderer;
}

export function allText(renderer) {
  return renderer.root
    .findAll(node => typeof node.props.children === 'string' || typeof node.props.children === 'number')
    .map(node => String(node.props.children))
    .join(' | ');
}

export async function press(renderer, label) {
  const target = renderer.root
    .findAll(
      node =>
        typeof node.props.onPress === 'function' &&
        (node.props.accessibilityLabel === label ||
          node.findAll(child => child.props.children === label).length > 0),
    )
    .at(-1);
  if (!target) throw new Error(`No pressable element labelled "${label}"`);
  await ReactTestRenderer.act(async () => {
    await target.props.onPress();
  });
  await flush();
}

export function findInput(renderer, label) {
  const { TextInput } = require('react-native');
  return renderer.root.find(node => node.type === TextInput && node.props.accessibilityLabel === label);
}

export async function typeInto(renderer, label, value) {
  const input = findInput(renderer, label);
  await ReactTestRenderer.act(async () => {
    input.props.onChangeText(value);
  });
}

export function mockFetch(routes) {
  globalThis.fetch = jest.fn(async (url, options = {}) => {
    const path = new URL(url).pathname;
    const route = routes[path];
    if (!route) throw new Error(`Unexpected request to ${path}`);
    const reply = typeof route === 'function' ? route(JSON.parse(options.body || '{}')) : route;
    if (reply instanceof Error) throw reply;
    return {
      status: reply.status,
      ok: reply.status >= 200 && reply.status < 300,

      text: async () => {
        if (reply.raw !== undefined) return reply.raw;
        return reply.body === undefined ? '' : JSON.stringify(reply.body);
      },
    };
  });
  return globalThis.fetch;
}

export async function unmount(renderer) {
  await ReactTestRenderer.act(async () => {
    renderer.unmount();
  });
}
