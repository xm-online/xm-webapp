import { Injectable } from '@angular/core';
import { LocalStorageService, SessionStorageService } from 'ngx-webstorage';

import {
    AUTH_SYNC_CHANNEL_ID,
    AUTH_SYNC_CHANNEL_NAME,
    AUTH_TOKEN,
    IDP_CLIENT,
    REFRESH_TOKEN,
} from './xm-authentication-store.constants';

const TAB_OVERRIDE_SUFFIX = '_tabOverride';

@Injectable()
export class XmAuthenticationStoreService {
    private channelId = AUTH_SYNC_CHANNEL_ID;
    private channel: BroadcastChannel;


    constructor(
        private localStorage: LocalStorageService,
        private sessionStorage: SessionStorageService,
    ) {
        this.setBroadcastChannelConfiguration();
    }

    public storeAuthenticationToken(jwt: string, rememberMe: boolean = false): void {
        this.channel.postMessage({type: AUTH_TOKEN, payload: {jwt, rememberMe, id: this.channelId}});
        this.storeToken(AUTH_TOKEN, jwt, rememberMe);
    }

    public storeRefreshToken(jwt: string, rememberMe: boolean = false): void {
        this.channel.postMessage({type: REFRESH_TOKEN, payload: {jwt, rememberMe, id: this.channelId}});
        this.storeToken(REFRESH_TOKEN, jwt, rememberMe);
    }

    public isRememberMe(): boolean {
        return this.localStorage.retrieve(REFRESH_TOKEN) != null;
    }

    public getAuthenticationToken(): string {
        return this.retrieveToken(AUTH_TOKEN);
    }

    public hasAuthenticationToken(): boolean {
        return !!this.getAuthenticationToken();
    }

    public hasRefreshToken(): boolean {
        return !!this.getRefreshToken();
    }

    public getRefreshToken(): string {
        return this.retrieveToken(REFRESH_TOKEN);
    }

    private storeToken(key: string, jwt: string, rememberMe: boolean): void {
        if (rememberMe) {
            this.localStorage.store(key, jwt);
            this.sessionStorage.clear(this.tabOverrideKey(key));
        } else if (this.isRememberMe()) {
            // Explicit per-tab token (e.g. from a URL query) over a shared "remember me" session.
            this.sessionStorage.store(this.tabOverrideKey(key), true);
        }
        this.sessionStorage.store(key, jwt);
    }

    /**
     * "Remember me" tokens are shared across tabs via localStorage, which always holds the latest
     * rotated pair. A frozen/discarded tab may keep a stale pair in its sessionStorage, and the
     * backend rejects a reused refresh token (session_replaced), so prefer localStorage unless
     * this tab explicitly stored its own token.
     */
    private retrieveToken(key: string): string {
        if (this.isRememberMe() && !this.sessionStorage.retrieve(this.tabOverrideKey(key))) {
            return this.localStorage.retrieve(key) || this.sessionStorage.retrieve(key);
        }
        return this.sessionStorage.retrieve(key) || this.localStorage.retrieve(key);
    }

    private tabOverrideKey(key: string): string {
        return `${key}${TAB_OVERRIDE_SUFFIX}`;
    }

    private setBroadcastChannelConfiguration(): void {
        this.channel = new BroadcastChannel(AUTH_SYNC_CHANNEL_NAME);
    }

    public clear(saveIdpConfig?: boolean): void {
        this.localStorage.clear(AUTH_TOKEN);
        this.sessionStorage.clear(AUTH_TOKEN);
        this.localStorage.clear(REFRESH_TOKEN);
        this.sessionStorage.clear(REFRESH_TOKEN);
        this.sessionStorage.clear(this.tabOverrideKey(AUTH_TOKEN));
        this.sessionStorage.clear(this.tabOverrideKey(REFRESH_TOKEN));
        if (!saveIdpConfig) {
            this.localStorage.clear(IDP_CLIENT);
            this.sessionStorage.clear(IDP_CLIENT);
        }
    }
}
