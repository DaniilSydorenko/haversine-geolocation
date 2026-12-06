import { describe, expect, it } from 'vitest';

import { assertDistanceUnit, convertDistance } from '../src/v2/units';

describe('V2 distance units', () => {
    it('keeps metres unchanged', () => {
        expect(convertDistance(12.5, 'm', 'm')).toBe(12.5);
    });

    it('converts kilometres to metres exactly', () => {
        expect(convertDistance(1.234, 'km', 'm')).toBe(1234);
    });

    it('converts metres to kilometres without presentation rounding', () => {
        expect(convertDistance(1234.567, 'm', 'km')).toBeCloseTo(1.234567, 12);
    });

    it('uses the international mile definition', () => {
        expect(convertDistance(1, 'mi', 'm')).toBe(1609.344);
        expect(convertDistance(1609.344, 'm', 'mi')).toBeCloseTo(1, 12);
    });

    it('converts kilometres and miles without V1 rounding', () => {
        const miles = convertDistance(10, 'km', 'mi');

        expect(miles).toBeCloseTo(6.2137119223733395, 12);
    });

    it('converts fractional miles to kilometres including signed values', () => {
        expect(convertDistance(0.125, 'mi', 'km')).toBeCloseTo(0.201168, 6);
        expect(convertDistance(-0.125, 'mi', 'km')).toBeCloseTo(-0.201168, 6);
    });

    it('round-trips between units within floating-point tolerance', () => {
        const source = 123.456789;
        const miles = convertDistance(source, 'km', 'mi');
        const roundTrip = convertDistance(miles, 'mi', 'km');

        expect(roundTrip).toBeCloseTo(source, 12);
    });

    it('keeps kilometres and miles unchanged for ordinary finite fractional values', () => {
        expect(convertDistance(1.5, 'km', 'km')).toBe(1.5);
        expect(convertDistance(2.375, 'mi', 'mi')).toBe(2.375);
    });

    it('round-trips negative fractional miles through kilometres within floating-point tolerance', () => {
        const source = -0.75;
        const kilometres = convertDistance(source, 'mi', 'km');
        const roundTrip = convertDistance(kilometres, 'km', 'mi');

        expect(roundTrip).toBeCloseTo(source, 12);
    });

    it('allows zero and negative numeric conversion primitives', () => {
        expect(convertDistance(0, 'km', 'm')).toBe(0);
        expect(convertDistance(-1, 'km', 'm')).toBe(-1000);
    });

    it('rejects non-finite distance values', () => {
        expect(() => convertDistance(NaN, 'm', 'km')).toThrowError(TypeError);
        expect(() => convertDistance(Infinity, 'm', 'km')).toThrowError(TypeError);
        expect(() => convertDistance(-Infinity, 'm', 'km')).toThrowError(TypeError);
    });

    it('rejects unknown units', () => {
        expect(() => assertDistanceUnit('yards')).toThrowError(TypeError);
        expect(() =>
            convertDistance(1, 'yards' as unknown as Parameters<typeof convertDistance>[1], 'm'),
        ).toThrowError(TypeError);
        expect(() =>
            convertDistance(1, 'm', 'yards' as unknown as Parameters<typeof convertDistance>[2]),
        ).toThrowError(TypeError);
    });

    it('accepts supported distance unit literals', () => {
        expect(() => assertDistanceUnit('m')).not.toThrow();
        expect(() => assertDistanceUnit('km')).not.toThrow();
        expect(() => assertDistanceUnit('mi')).not.toThrow();
    });

    it('rejects non-string and malformed unit values', () => {
        expect(() => assertDistanceUnit(null)).toThrowError(TypeError);
        expect(() => assertDistanceUnit(undefined)).toThrowError(TypeError);
        expect(() => assertDistanceUnit(1)).toThrowError(TypeError);
        expect(() => assertDistanceUnit(['km'])).toThrowError(TypeError);
        expect(() => assertDistanceUnit({ unit: 'km' })).toThrowError(TypeError);
    });
});
