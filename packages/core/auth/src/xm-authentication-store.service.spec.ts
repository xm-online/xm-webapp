import { TestBed } from '@angular/core/testing';
import { LocalStorageService, SessionStorageService } from 'ngx-webstorage';

import { XmAuthenticationStoreService } from './xm-authentication-store.service';
import { AUTH_TOKEN, REFRESH_TOKEN } from './xm-authentication-store.constants';

describe('XmAuthenticationStoreService', () => {
    let local: Record<string, unknown>;
    let session: Record<string, unknown>;
    const storageMock = (data: () => Record<string, unknown>): unknown => ({
        retrieve: (k: string) => data()[k] ?? null,
        store: (k: string, v: unknown) => data()[k] = v,
        clear: (k: string) => delete data()[k],
    });
    let service: XmAuthenticationStoreService;

    beforeEach(() => {
        local = {};
        session = {};
        TestBed.configureTestingModule({
            providers: [
                {provide: SessionStorageService, useValue: storageMock(() => session)},
                {provide: LocalStorageService, useValue: storageMock(() => local)},
                XmAuthenticationStoreService],
        });
        service = TestBed.inject(XmAuthenticationStoreService);
    });

    it('should prefer the shared localStorage tokens for a "remember me" session', () => {
        session[AUTH_TOKEN] = 'stale-at';
        session[REFRESH_TOKEN] = 'stale-rt';
        local[AUTH_TOKEN] = 'fresh-at';
        local[REFRESH_TOKEN] = 'fresh-rt';

        expect(service.getAuthenticationToken()).toBe('fresh-at');
        expect(service.getRefreshToken()).toBe('fresh-rt');
    });

    it('should prefer the per-tab sessionStorage tokens without "remember me"', () => {
        session[AUTH_TOKEN] = 'tab-at';
        session[REFRESH_TOKEN] = 'tab-rt';
        local[AUTH_TOKEN] = 'other-at';

        expect(service.getAuthenticationToken()).toBe('tab-at');
        expect(service.getRefreshToken()).toBe('tab-rt');
    });

    it('should keep an explicit per-tab authentication token over a "remember me" session', () => {
        local[AUTH_TOKEN] = 'shared-at';
        local[REFRESH_TOKEN] = 'shared-rt';

        service.storeAuthenticationToken('url-at', false);

        expect(service.getAuthenticationToken()).toBe('url-at');
        expect(service.getRefreshToken()).toBe('shared-rt');
    });

    it('should return to the shared token after a "remember me" token is stored', () => {
        local[REFRESH_TOKEN] = 'shared-rt';
        service.storeAuthenticationToken('url-at', false);

        service.storeAuthenticationToken('refreshed-at', true);
        local[AUTH_TOKEN] = 'peer-refreshed-at';

        expect(service.getAuthenticationToken()).toBe('peer-refreshed-at');
    });
});
