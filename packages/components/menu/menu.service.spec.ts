import { MenuService } from './menu.service';
import { MenuCategory, MenuItem } from './menu.interface';

describe('MenuService', () => {
    let service: MenuService;
    let router: jasmine.SpyObj<{ isActive: (url: string, options: unknown) => boolean; url: string }>;

    beforeEach(() => {
        router = jasmine.createSpyObj('Router', ['isActive']);
        router.url = '/dashboard/hidden-page';
        const breakpointObserver = jasmine.createSpyObj('BreakpointObserver', ['observe', 'isMatched']);
        breakpointObserver.observe.and.returnValue({pipe: () => undefined});
        service = new MenuService(breakpointObserver, null, null, null, null, router as never, null);
    });

    describe('isActiveUrl', () => {
        it('should not call router.isActive when url is missing', () => {
            const result = service.isActiveUrl({} as MenuCategory);

            expect(result).toBeFalse();
            expect(router.isActive).not.toHaveBeenCalled();
        });

        it('should return router result for item with url', () => {
            router.isActive.and.returnValue(true);

            const result = service.isActiveUrl({url: ['/dashboard', 'page']} as MenuItem);

            expect(result).toBeTrue();
            expect(router.isActive).toHaveBeenCalledWith('/dashboard/page', jasmine.objectContaining({paths: 'exact'}));
        });

        it('should fall back to activeItemPathPatterns when route is not active', () => {
            router.isActive.and.returnValue(false);

            const item = {url: ['/dashboard', 'page'], activeItemPathPatterns: ['hidden-page$']} as unknown as MenuItem;

            expect(service.isActiveUrl(item)).toBeTrue();
        });

        it('should use activeItemPathPatterns for item without url', () => {
            const item = {activeItemPathPatterns: ['hidden-page$']} as unknown as MenuItem;

            expect(service.isActiveUrl(item)).toBeTrue();
            expect(router.isActive).not.toHaveBeenCalled();
        });
    });
});
