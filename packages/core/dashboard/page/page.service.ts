import { inject, Injectable, OnDestroy } from '@angular/core';
// import { XmLogger, XmLoggerService } from '@xm-ngx/logger';
import { BehaviorSubject, combineLatest, Observable, ReplaySubject } from 'rxjs';
import { map, take } from 'rxjs/operators';
import { DashboardStore } from '../dashboard-store.service';
import { DashboardWidget } from '../models/dashboard-widget.model';
import { AppStore } from '@xm-ngx/ngrx-store';
import { AppStoreSource } from '@xm-ngx/ngrx-store';

export interface Page<C = unknown, L = unknown> {
    id?: number;
    name?: string;
    owner?: string;
    typeKey?: string;
    layout?: L;
    config?: C;
    isPublic?: boolean;
    widgets?: DashboardWidget[];
}

@Injectable({
    providedIn: 'root',
})
export class PageService<T extends Page = Page> implements OnDestroy {
    private appStore = inject<AppStoreSource>(AppStore);
    private _active$: ReplaySubject<T | null> = new ReplaySubject(1);
    private _preview$ = new BehaviorSubject<T | null>(null);

    // private logger: XmLogger;

    constructor(
        private dashboard: DashboardStore,
        // protected loggerService: XmLoggerService,
    ) {
        // this.logger = this.loggerService.create({ name: 'PageService' });
    }

    public active$(withPreview = false): Observable<T | null> {
        return withPreview
            ? combineLatest([this._active$, this._preview$]).pipe(map(([page, preview]) => page && preview?.id === page.id ? preview : page))
            : this._active$.asObservable();
    }

    public preview(page: T | null): void {
        if (page === this._preview$.value) {
            return;
        }
        this._preview$.next(page);
    }

    public isPreviewing(id: number): boolean {
        return id != null && this._preview$.value?.id === id;
    }

    public load(idOrSlug: string | null): void {
        console.info(`Load dashboard idOrSlug="${idOrSlug}".`);
        this.loadPage(idOrSlug);
    }

    public ngOnDestroy(): void {
        this._active$.complete();
        delete this._active$;
    }

    public setActive(dashboard: T | null): void {
        this._active$.next(dashboard);
    }

    private loadPage(idOrSlug: string | null): void {
        if (idOrSlug) {
            this.dashboard.getByIdOrSlug(idOrSlug)
                .pipe(take(1))
                .subscribe((i) => {
                    this.appStore.updateDashboard(i);
                    this._active$.next(i as T);
                });
        } else {
            this._active$.next(null);
        }
    }

}
