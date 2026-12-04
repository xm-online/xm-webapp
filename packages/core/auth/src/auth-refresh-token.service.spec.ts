import { TestBed } from '@angular/core/testing';
import { LocalStorageService, SessionStorageService } from 'ngx-webstorage';
import { XmCoreConfig } from '@xm-ngx/core';

import { AuthRefreshTokenService, EXPIRES_DATE_FIELD } from './auth-refresh-token.service';
import { REFRESH_TOKEN } from './xm-authentication-store.constants';

describe('AuthRefreshTokenService', () => {
    let service: AuthRefreshTokenService;
    let local: Record<string, unknown>;
    let session: Record<string, unknown>;
    let coreConfig: Partial<XmCoreConfig>;

    beforeEach(() => {
        local = {};
        session = {};
        coreConfig = {SINGLE_SESSION_TAB_SYNC: true};
        TestBed.configureTestingModule({
            providers: [
                {provide: LocalStorageService, useValue: {retrieve: (k: string) => local[k] ?? null}},
                {provide: SessionStorageService, useValue: {retrieve: (k: string) => session[k] ?? null}},
                {provide: XmCoreConfig, useValue: coreConfig},
                AuthRefreshTokenService,
            ],
        });
        service = TestBed.inject<AuthRefreshTokenService>(AuthRefreshTokenService);
    });

    it('should read the shared expiry when tab sync is enabled for a "remember me" session', () => {
        local[REFRESH_TOKEN] = 'rt';
        session[EXPIRES_DATE_FIELD] = 1000;
        local[EXPIRES_DATE_FIELD] = 2000;

        expect(service.getExpirationTime()).toBe(2000);
    });

    it('should read the per-tab expiry when tab sync is disabled', () => {
        coreConfig.SINGLE_SESSION_TAB_SYNC = false;
        local[REFRESH_TOKEN] = 'rt';
        session[EXPIRES_DATE_FIELD] = 1000;
        local[EXPIRES_DATE_FIELD] = 2000;

        expect(service.getExpirationTime()).toBe(1000);
    });
});
