import { TestBed } from '@angular/core/testing';
import { LocalStorageService, SessionStorageService } from 'ngx-webstorage';

import { XmAuthenticationStoreService } from './xm-authentication-store.service';
import { AUTH_TOKEN, REFRESH_TOKEN } from './xm-authentication-store.constants';

describe('XmAuthenticationStoreService', () => {
    let local: Record<string, string>;
    let session: Record<string, string>;
    let service: XmAuthenticationStoreService;

    beforeEach(() => {
        local = {};
        session = {};
        TestBed.configureTestingModule({
            providers: [
                {provide: SessionStorageService, useValue: {retrieve: (k: string) => session[k] ?? null}},
                {provide: LocalStorageService, useValue: {retrieve: (k: string) => local[k] ?? null}},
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
});
