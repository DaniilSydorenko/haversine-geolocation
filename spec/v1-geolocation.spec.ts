import { afterEach, describe, expect, it, vi } from 'vitest';

import HaversineGeolocation from '../src/index';

describe('V1 isGeolocationAvailable', () => {
    afterEach(() => {
        vi.unstubAllGlobals();
        vi.restoreAllMocks();
    });

    it('resolves with the native position object', async () => {
        const position = {
            coords: {
                accuracy: 5,
                altitude: null,
                altitudeAccuracy: null,
                heading: null,
                latitude: 52.2297,
                longitude: 21.0122,
                speed: null,
            },
            timestamp: 123456789,
        } as GeolocationPosition;

        const nativeGetCurrentPosition = vi.fn((success: PositionCallback) => {
            success(position);
        });

        vi.stubGlobal('navigator', {
            geolocation: {
                getCurrentPosition: nativeGetCurrentPosition,
            },
        });

        await expect(HaversineGeolocation.isGeolocationAvailable()).resolves.toBe(position);
        expect(nativeGetCurrentPosition).toHaveBeenCalledTimes(1);
    });

    it('rejects with Error: Permission denied when the native error code is 1', async () => {
        const error = {
            code: 1,
            message: 'Permission denied',
            PERMISSION_DENIED: 1,
            POSITION_UNAVAILABLE: 2,
            TIMEOUT: 3,
        } as GeolocationPositionError;

        vi.stubGlobal('navigator', {
            geolocation: {
                getCurrentPosition: vi.fn(
                    (_success: PositionCallback, failure?: PositionErrorCallback | null) => {
                        failure?.(error);
                    },
                ),
            },
        });

        await expect(HaversineGeolocation.isGeolocationAvailable()).rejects.toThrow(
            'Error: Permission denied',
        );
    });

    it('rejects with Error: Position unavailable when the native error code is 2', async () => {
        const error = {
            code: 2,
            message: 'Position unavailable',
            PERMISSION_DENIED: 1,
            POSITION_UNAVAILABLE: 2,
            TIMEOUT: 3,
        } as GeolocationPositionError;

        vi.stubGlobal('navigator', {
            geolocation: {
                getCurrentPosition: vi.fn(
                    (_success: PositionCallback, failure?: PositionErrorCallback | null) => {
                        failure?.(error);
                    },
                ),
            },
        });

        await expect(HaversineGeolocation.isGeolocationAvailable()).rejects.toThrow(
            'Error: Position unavailable',
        );
    });

    it('rejects with Error: Timeout when the native error code is 3', async () => {
        const error = {
            code: 3,
            message: 'Timeout',
            PERMISSION_DENIED: 1,
            POSITION_UNAVAILABLE: 2,
            TIMEOUT: 3,
        } as GeolocationPositionError;

        vi.stubGlobal('navigator', {
            geolocation: {
                getCurrentPosition: vi.fn(
                    (_success: PositionCallback, failure?: PositionErrorCallback | null) => {
                        failure?.(error);
                    },
                ),
            },
        });

        await expect(HaversineGeolocation.isGeolocationAvailable()).rejects.toThrow(
            'Error: Timeout',
        );
    });

    it('rejects with Error: Geolocation disabled in your browser when navigator has no geolocation API', async () => {
        vi.stubGlobal('navigator', {});

        await expect(HaversineGeolocation.isGeolocationAvailable()).rejects.toThrow(
            'Error: Geolocation disabled in your browser',
        );
    });

    it('rejects with a TypeError when navigator is undefined', async () => {
        vi.stubGlobal('navigator', undefined);

        await expect(HaversineGeolocation.isGeolocationAvailable()).rejects.toThrow(TypeError);
    });
});
