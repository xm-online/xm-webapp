import { TestBed } from '@angular/core/testing';
import { XmApplicationConfigService } from '@xm-ngx/core/config';
import { XmToasterService } from '@xm-ngx/toaster';
import {
    DashboardConfigHistoryNavigationService,
    DashboardHistoryTarget,
} from './dashboard-config-history-navigation.service';

describe('DashboardConfigHistoryNavigationService', () => {
    const config = {
        dashboardHistory: {
            source: 'git',
            projectUrl: 'https://gitlab.dc/itsmartflex/mw-ms-config-repository',
            ref: 'mw-dev-b2c',
            tenantPath: 'config/tenants/XM',
            dashboardPath: 'dashboard/dashboards/{typeKey}-{id}.yml',
        },
    };

    let service: DashboardConfigHistoryNavigationService;

    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: [
                DashboardConfigHistoryNavigationService,
                {
                    provide: XmApplicationConfigService,
                    useValue: { getAppConfig: () => config },
                },
                {
                    provide: XmToasterService,
                    useValue: { create: jasmine.createSpy('create') },
                },
            ],
        });
        service = TestBed.inject(DashboardConfigHistoryNavigationService);
    });

    it('builds the GitLab history URL for a dashboard', () => {
        const target: DashboardHistoryTarget = {
            itemType: 'dashboard',
            id: 750,
            typeKey: 'DUA.CAMPAIGNS',
        };

        expect(service.resolveGitHistoryUrl(target)).toBe(
            'https://gitlab.dc/itsmartflex/mw-ms-config-repository/-/commits/mw-dev-b2c/config/tenants/XM/dashboard/dashboards/DUA.CAMPAIGNS-750.yml',
        );
    });

    it('builds the containing dashboard history URL for a widget', () => {
        const target: DashboardHistoryTarget = {
            itemType: 'widget',
            id: 750,
            typeKey: 'DUA.CAMPAIGNS',
        };

        expect(service.resolveGitHistoryUrl(target)).toContain(
            '/config/tenants/XM/dashboard/dashboards/DUA.CAMPAIGNS-750.yml',
        );
    });

    it('uses the database source when Git source is omitted', () => {
        const dbService = TestBed.runInInjectionContext(() => {
            return new DashboardConfigHistoryNavigationService(
                { getAppConfig: () => ({}) } as XmApplicationConfigService,
                { create: jasmine.createSpy('create') } as unknown as XmToasterService,
            );
        });

        expect(dbService.isGitSource()).toBeFalse();
    });

    it('rejects a missing target path configuration in Git mode', () => {
        const invalidService = TestBed.runInInjectionContext(() => {
            return new DashboardConfigHistoryNavigationService(
                {
                    getAppConfig: () => ({
                        dashboardHistory: {
                            source: 'git',
                            projectUrl: config.dashboardHistory.projectUrl,
                            ref: config.dashboardHistory.ref,
                            tenantPath: config.dashboardHistory.tenantPath,
                        },
                    }),
                } as unknown as XmApplicationConfigService,
                { create: jasmine.createSpy('create') } as unknown as XmToasterService,
            );
        });

        expect(() => invalidService.resolveGitHistoryUrl({
            itemType: 'dashboard',
            id: 750,
            typeKey: 'DUA.CAMPAIGNS',
        })).toThrow();
    });

    it('reports an invalid history source without treating it as database mode', () => {
        const invalidService = TestBed.runInInjectionContext(() => {
            return new DashboardConfigHistoryNavigationService(
                {
                    getAppConfig: () => ({ dashboardHistory: { source: 'remote' } }),
                } as unknown as XmApplicationConfigService,
                { create: jasmine.createSpy('create') } as unknown as XmToasterService,
            );
        });

        expect(invalidService.isDatabaseSource()).toBeFalse();
        expect(invalidService.isGitSource()).toBeFalse();
    });
});
