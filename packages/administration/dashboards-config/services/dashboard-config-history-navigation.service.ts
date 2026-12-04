import { Injectable } from '@angular/core';
import { XmApplicationConfigService } from '@xm-ngx/core/config';
import { XmToasterService } from '@xm-ngx/toaster';
import { DASHBOARDS_TRANSLATES } from '../const';

export type DashboardHistorySource = 'db' | 'git';

export interface DashboardHistoryTarget {
    itemType: 'dashboard' | 'widget';
    id: number;
    typeKey: string;
}

interface DashboardHistoryRuntimeConfig {
    source?: DashboardHistorySource | string;
    projectUrl?: string;
    ref?: string;
    tenantPath?: string;
    dashboardPath?: string;
}

@Injectable({ providedIn: 'root' })
export class DashboardConfigHistoryNavigationService {
    private readonly historyConfig: DashboardHistoryRuntimeConfig;

    constructor(
        applicationConfigService: XmApplicationConfigService,
        private readonly toasterService: XmToasterService,
    ) {
        this.historyConfig = applicationConfigService.getAppConfig()?.dashboardHistory || {};
    }

    public isGitSource(): boolean {
        return this.getSource() === 'git';
    }

    public isDatabaseSource(): boolean {
        return this.getSource() === 'db';
    }

    public resolveGitHistoryUrl(target: DashboardHistoryTarget): string {
        if (!this.isGitSource()) {
            throw new Error(this.getSource() ? DASHBOARDS_TRANSLATES.historyGitMissingMetadata : DASHBOARDS_TRANSLATES.historyGitInvalidSource);
        }

        const projectUrl = this.getProjectUrl();
        const ref = this.encodeRef(this.historyConfig.ref);
        const tenantPath = this.encodePath(this.historyConfig.tenantPath);
        const filePath = this.resolveDashboardPath(target);

        return `${projectUrl}/-/commits/${ref}/${[tenantPath, filePath].filter(Boolean).join('/')}`;
    }

    public openGitHistory(target?: DashboardHistoryTarget): void {
        try {
            if (!target) {
                throw new Error(DASHBOARDS_TRANSLATES.historyGitMissingPath);
            }
            const url = this.resolveGitHistoryUrl(target);
            const openedWindow = window.open(url, '_blank', 'noopener,noreferrer');

            if (!openedWindow) {
                this.showError(DASHBOARDS_TRANSLATES.historyGitPopupBlocked);
            }
        } catch (error) {
            this.showError(error instanceof Error ? error.message : DASHBOARDS_TRANSLATES.historyGitInvalidRepositoryUrl);
        }
    }

    private resolveDashboardPath(target: DashboardHistoryTarget): string {
        const template = this.historyConfig.dashboardPath;

        if (!template) {
            throw new Error(DASHBOARDS_TRANSLATES.historyGitMissingPath);
        }

        const path = template
            .replaceAll('{typeKey}', target.typeKey)
            .replaceAll('{id}', String(target.id));

        if (path.includes('{')) {
            throw new Error(DASHBOARDS_TRANSLATES.historyGitMissingPath);
        }

        return this.encodePath(path);
    }

    private getProjectUrl(): string {
        if (!this.historyConfig.projectUrl) {
            throw new Error(DASHBOARDS_TRANSLATES.historyGitMissingMetadata);
        }

        let url: URL;
        try {
            url = new URL(this.historyConfig.projectUrl);
        } catch {
            throw new Error(DASHBOARDS_TRANSLATES.historyGitInvalidRepositoryUrl);
        }
        const isLocalHost = url.hostname === 'localhost' || url.hostname === '127.0.0.1';

        if (url.protocol !== 'https:' && !(url.protocol === 'http:' && isLocalHost)) {
            throw new Error(DASHBOARDS_TRANSLATES.historyGitInvalidRepositoryUrl);
        }
        if (url.username || url.password || url.search || url.hash || !url.pathname || url.pathname === '/') {
            throw new Error(DASHBOARDS_TRANSLATES.historyGitInvalidRepositoryUrl);
        }

        return url.toString().replace(/\/$/, '');
    }

    private encodeRef(ref: string): string {
        if (!ref || ref.includes('\\') || ref.includes('..')) {
            throw new Error(DASHBOARDS_TRANSLATES.historyGitMissingMetadata);
        }

        return encodeURIComponent(ref);
    }

    private encodePath(path: string): string {
        if (!path || path.startsWith('/') || path.includes('\\') || path.includes('//')) {
            throw new Error(DASHBOARDS_TRANSLATES.historyGitMissingPath);
        }

        const segments = path.split('/');
        if (segments.some(segment => !segment || segment === '.' || segment === '..' || decodeURIComponent(segment) !== segment)) {
            throw new Error(DASHBOARDS_TRANSLATES.historyGitMissingPath);
        }

        return segments.map(segment => encodeURIComponent(segment)).join('/');
    }

    private showError(text: string): void {
        this.toasterService.create({ type: 'danger', text });
    }

    private getSource(): DashboardHistorySource | null {
        const source = this.historyConfig.source;
        if (source === undefined) {
            return 'db';
        }
        return source === 'db' || source === 'git' ? source : null;
    }
}
