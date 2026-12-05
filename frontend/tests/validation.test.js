import test from 'node:test';
import assert from 'node:assert/strict';
import { responseFieldErrors, validateFields, validationFields } from '../validation.js';

const limits = { width: { min: '2', max: '40' }, height: { min: '2', max: '40' } };
const values = { latitude: '', longitude: '', width: '12', height: '16' };

test('422 details map known fields and strip the pydantic prefix', () => {
  assert.deepEqual(responseFieldErrors({ detail: [
    ...validationFields.map(field => ({ loc: ['body', field], msg: `Value error, Invalid ${field}` })),
    { loc: ['body', 'latitude'], msg: 'Another error' },
    { loc: ['body', 'theme'], msg: 'Unknown theme' },
    { loc: ['body'], msg: 'Provide both coordinates' },
  ] }), Object.fromEntries(validationFields.map(field => [field, `Invalid ${field}`])));
  assert.deepEqual(responseFieldErrors({ detail: [{ loc: ['body', 'city'], msg: 'Required' }] }), { city: 'Required' });
});

test('unmapped and malformed responses leave the generic panel error available', () => {
  for (const body of [null, {}, { detail: 'Unavailable' }, { detail: [null, {}, { loc: 'city', msg: 'Invalid' },
    { loc: ['city'], msg: null }, { loc: ['country'], msg: '' }, { loc: ['theme'], msg: 'Invalid' }] }]) {
    assert.deepEqual(responseFieldErrors(body), {});
  }
});

test('coordinates allow empty input, decimal and DMS at inclusive backend limits', () => {
  for (const [latitude, longitude] of [['', ''], [' ', '180'], ['85', '-180'], ['-85', '180'],
    [`50°27′0″N`, `30°31′0″E`], [`85°0′0″S`, `180°0′0″W`]]) {
    assert.deepEqual(validateFields({ ...values, latitude, longitude }, limits), {});
  }
});

test('coordinates the preview parser cannot read are left to the backend', () => {
  for (const text of ['.5', 'abc', '10 75']) {
    assert.deepEqual(validateFields({ ...values, latitude: text, longitude: text }, limits), {});
  }
});

test('coordinates reject readable values beyond backend limits', () => {
  for (const [field, bad] of [['latitude', '85.001'], ['latitude', '-86'],
    ['longitude', '180.001'], ['longitude', '-181'], ['longitude', `181°0′0″E`], ['latitude', '86°0′0″S']]) {
    const errors = validateFields({ ...values, [field]: bad }, limits);
    assert.deepEqual(Object.keys(errors), [field]);
    assert.match(errors[field], /Enter a valid/);
  }
});

test('dimensions use input limits and reject empty, nonfinite and out of range values', () => {
  assert.deepEqual(validateFields({ ...values, width: '2', height: '40' }, limits), {});
  for (const bad of ['', ' ', '1.9', '40.1', 'Infinity', 'abc']) {
    assert.deepEqual(Object.keys(validateFields({ ...values, width: bad, height: bad }, limits)), ['width', 'height']);
  }
  assert.deepEqual(Object.keys(validateFields(values, { width: { min: '13', max: '20' }, height: limits.height })), ['width']);
});
