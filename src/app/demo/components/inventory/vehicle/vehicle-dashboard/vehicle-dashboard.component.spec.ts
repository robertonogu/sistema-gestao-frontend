import { of, throwError } from 'rxjs';
import { VehicleDashboardComponent } from './vehicle-dashboard.component';

describe('VehicleDashboardComponent', () => {
  let errorHandler: jasmine.SpyObj<any>;

  function open(status: number): VehicleDashboardComponent {
    errorHandler = jasmine.createSpyObj('ErrorHandler', ['handleError']);
    const component = new VehicleDashboardComponent(
      { snapshot: { paramMap: { get: () => '1' } } } as any,
      {} as any,
      { getVehicle: () => throwError(() => ({ status })) } as any,
      { getVehicleExpenses: () => of([]) } as any,
      { configUpdate$: of() } as any,
      errorHandler);
    component.ngOnInit();
    return component;
  }

  it('says the vehicle does not exist only on 404', () => {
    const component = open(404);

    expect(component.notFound).toBeTrue();
    expect(component.loadFailed).toBeFalse();
    expect(errorHandler.handleError).not.toHaveBeenCalled();
  });

  it('reports any other failure as a loading problem', () => {
    const component = open(500);

    expect(component.loadFailed).toBeTrue();
    expect(component.loading).toBeFalse();
    expect(errorHandler.handleError).toHaveBeenCalled();
  });
});
