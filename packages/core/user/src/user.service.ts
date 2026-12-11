import { HttpClient, HttpParams, HttpResponse } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { SKIP_ERROR_HANDLER_INTERCEPTOR_HEADERS } from '@xm-ngx/core';
import { XmUser } from './xm-user-model';
import * as _ from 'lodash';
import { Observable, zip } from 'rxjs';

@Injectable()
export class UserService<T extends XmUser = any> {
    protected resourceUrl: string = 'uaa/api/users';
    protected resourceUrlByLogin: string = `${this.resourceUrl}/logins-contains`;
    protected resourceUrlByAuthorityContains: string = `${this.resourceUrl}/filter`;

    constructor(protected http: HttpClient) {
    }

    public create(user: T): Observable<HttpResponse<T>> {
        return this.http.post<T>(this.resourceUrl, user, {observe: 'response'});
    }

    public update(user: T): Observable<HttpResponse<T>> {
        return this.http.put<T>(this.resourceUrl, user, {observe: 'response'});
    }

    public enable2FA(userKey: string, email: string): Observable<HttpResponse<any>> {
        return this.http.post(`${this.resourceUrl}/${userKey}/tfa_enable`, {
            otpChannelSpec: {
                channelType: 'email',
                destination: email,
            },
        }, {observe: 'response'});
    }

    public disable2FA(userKey: string): Observable<HttpResponse<any>> {
        return this.http.post(`${this.resourceUrl}/${userKey}/tfa_disable`, {}, {observe: 'response'});
    }

    public find(userKey: string): Observable<T> {
        return this.http.get<T>(`${this.resourceUrl}/${userKey}`);
    }

    public loginContains(req: any): Observable<any> {
        let params = new HttpParams();
        if (req) {
            params = params.set('page', req.page);
            params = params.set('size', req.size);
            if (req.sort) {
                req.sort.forEach((val) => {
                    params = params.append('sort', val);
                });
            }
            if (req.login) {
                params = params.set('login', req.login);
            }
        }

        return this.http.get(this.resourceUrlByLogin, {params, observe: 'response'});
    }

    public findPublic(userKey: string): Observable<T> {
        return this.http.get<T>(`${this.resourceUrl}/${userKey}/public`, {headers: SKIP_ERROR_HANDLER_INTERCEPTOR_HEADERS});
    }

    public getByUserKeys(userKeys: string[]): Observable<T[]> {
        const unique = _.uniq(userKeys);
        const obs = _.map<string, Observable<T>>(unique, (i) => this.findPublic(i));
        return zip(...obs);
    }

    public findByLogin(login: string, skipErrorHandler = false): Observable<HttpResponse<T>> {
        let params = new HttpParams();
        params = params.set('login', login);
        return this.http.get<T>(`${this.resourceUrl}/logins`, {
            params,
            observe: 'response',
            ...(skipErrorHandler ? {headers: SKIP_ERROR_HANDLER_INTERCEPTOR_HEADERS} : {}),
        });
    }

    public query(req?: any): Observable<HttpResponse<T[]>> {
        const requestUrl = req?.authority ? this.resourceUrlByAuthorityContains : this.resourceUrl;

        let params = new HttpParams();
        if (req) {
            params = params.set('page', req.page);
            params = params.set('size', req.size);
            if (req.sort) {
                req.sort.forEach((val) => {
                    params = params.append('sort', val);
                });
            }

            if (req.roleKey) {
                params = params.set('roleKey', req.roleKey);
            }

            if (req.authority) {
                params = params.set('authority.contains', req.authority);
            }
        }

        return this.http.get<T[]>(requestUrl, {params, observe: 'response'});
    }

    public delete(userKey: string): Observable<HttpResponse<any>> {
        return this.http.delete(`${this.resourceUrl}/${userKey}`, {observe: 'response'});
    }

    public updateLogins(user: T): Observable<HttpResponse<T>> {
        return this.http.put<T>(`${this.resourceUrl}/logins`, user, {observe: 'response'});
    }

    public getOnlineUsers(): Observable<HttpResponse<T>> {
        return this.http.get<T>('uaa/api/onlineUsers', {observe: 'response'});
    }


    public unblock(user: { userKey?: string | number }): Observable<void> {
        return this.http.put<void>(`/uaa/api/users/${user.userKey}/activate`, null);
    }

    public block(user: { userKey?: string | number }): Observable<void> {
        return this.http.put<void>(`/uaa/api/users/${user.userKey}/block`, null);
    }

    public getUsersByFilter(query: string): Observable<T[]> {
        return this.http.get<T[]>('/uaa/api/users/filter?' + query);
    }
}
