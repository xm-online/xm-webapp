import { inject, Injectable, Injector, OnDestroy } from '@angular/core';
import { BehaviorSubject, combineLatest, defer, Observable, Subscription } from 'rxjs';
import { NavigationEnd, Router } from '@angular/router';
import { filter, map, startWith } from 'rxjs/operators';
import { PageService } from '@xm-ngx/core/dashboard';

import { XmBreadcrumb } from '../interfaces/xm-breadcrumb.interface';
import { XmBreadcrumbResolver } from '../reolvers/xm-breadcrumb.resolver';

@Injectable()
export class XmBreadcrumbStore implements OnDestroy {

    private readonly breadcrumbs = new BehaviorSubject<XmBreadcrumb[]>([]);
    private readonly injector = inject(Injector);

    public readonly breadcrumbs$: Observable<XmBreadcrumb[]> = defer(() => {
        let pageService: PageService;
        try {
            pageService = this.injector.get(PageService);
        } catch {
            return this.breadcrumbs.asObservable();
        }
        return combineLatest([this.breadcrumbs, pageService.active$(true).pipe(startWith(null))]).pipe(
            map(([breadcrumbs, page]) => {
                const label = page && pageService.isPreviewing(page.id) && ((page.config as { name?: string })?.name || page.name);
                return label && breadcrumbs.length
                    ? [...breadcrumbs.slice(0, -1), {...breadcrumbs[breadcrumbs.length - 1], label}]
                    : breadcrumbs;
            }),
        );
    });

    private subscription: Subscription;

    constructor(
        private router: Router,
        private breadcrumbResolver: XmBreadcrumbResolver,
    ) {
        this.subscription = this.router.events.pipe(
            filter((event) => event instanceof NavigationEnd),
        ).subscribe(() => this.load());
        this.load();
    }

    public ngOnDestroy(): void {
        this.breadcrumbs.complete();
        this.subscription.unsubscribe();
    }

    private load(): void {
        const root = this.router.routerState.snapshot.root;
        const breadcrumbs: XmBreadcrumb[] = this.breadcrumbResolver.getBreadcrumbs(root);
        this.breadcrumbs.next(breadcrumbs);
    }
}
