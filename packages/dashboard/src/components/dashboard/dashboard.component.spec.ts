import { Injector, provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router } from '@angular/router';
import { XmEventManager, XmSessionService } from '@xm-ngx/core';
import { DashboardStore, PageService } from '@xm-ngx/core/dashboard';
import { XmDynamicControllerInjectorFactoryService } from '@xm-ngx/dynamic';
import { Spec, XmEntitySpecWrapperService } from '@xm-ngx/entity';
import { XmLoggerService } from '@xm-ngx/logger';
import { NEVER, of, Subject } from 'rxjs';
import { DashboardComponent } from './dashboard.component';
import { PageTitleService } from './page-title.service';

describe('DashboardComponent async rendering', () => {
    let fixture: ComponentFixture<DashboardComponent>;
    let resolveSpec: (spec: Spec) => void;
    let resolveInjector: (injector: Injector) => void;
    let pages: Subject<any>;

    beforeEach(async () => {
        pages = new Subject();
        const spec = new Promise<Spec>(resolve => resolveSpec = resolve);
        const injector = new Promise<Injector>(resolve => resolveInjector = resolve);

        await TestBed.configureTestingModule({
            declarations: [DashboardComponent],
            providers: [
                provideZonelessChangeDetection(),
                {provide: Router, useValue: {navigateByUrl: jasmine.createSpy()}},
                {provide: ActivatedRoute, useValue: {params: of({}), snapshot: {data: {}}}},
                {provide: DashboardStore, useValue: {}},
                {provide: XmEntitySpecWrapperService, useValue: {spec: () => spec}},
                {provide: PageService, useValue: {load: () => undefined, active$: () => pages}},
                {provide: XmSessionService, useValue: {isActive: () => of(true)}},
                {provide: XmEventManager, useValue: {listenTo: () => NEVER}},
                {provide: XmLoggerService, useValue: {create: () => ({info: () => undefined})}},
                {provide: XmDynamicControllerInjectorFactoryService, useValue: {defineProviders: () => injector}},
            ],
        }).overrideComponent(DashboardComponent, {
            set: {
                template: '@if (spec && injector) { <span>Ready</span> }',
                providers: [{provide: PageTitleService, useValue: {init: () => undefined}}],
            },
        }).compileComponents();

        fixture = TestBed.createComponent(DashboardComponent);
        fixture.detectChanges();
    });

    it('renders when the specification resolves after the dashboard injector', async () => {
        pages.next({config: {}, widgets: []});
        await fixture.whenStable();
        expect(fixture.nativeElement.textContent).not.toContain('Ready');

        resolveSpec({} as Spec);
        // The spec promise is consumed by a `.then()` callback, which runs in a later microtask.
        await Promise.resolve();
        await fixture.whenStable();

        expect(fixture.nativeElement.textContent).toContain('Ready');
    });

    it('renders when async controller injection finishes after the specification', async () => {
        resolveSpec({} as Spec);
        await fixture.whenStable();
        pages.next({config: {controllers: [{key: 'controller'}]}, widgets: []});
        await fixture.whenStable();
        expect(fixture.nativeElement.textContent).not.toContain('Ready');

        resolveInjector(TestBed.inject(Injector));
        // The controller promise feeds an RxJS chain, not a template async pipe.
        await Promise.resolve();
        await Promise.resolve();
        await fixture.whenStable();

        expect(fixture.nativeElement.textContent).toContain('Ready');
    });
});
