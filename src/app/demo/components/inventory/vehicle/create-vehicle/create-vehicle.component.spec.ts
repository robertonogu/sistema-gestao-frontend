import { of, throwError } from 'rxjs';
import { CreateVehicleComponent } from './create-vehicle.component';

describe('CreateVehicleComponent', () => {
  let messages: jasmine.SpyObj<any>;
  let vehicles: jasmine.SpyObj<any>;
  let component: CreateVehicleComponent;

  beforeEach(() => {
    messages = jasmine.createSpyObj('MessageService', ['add']);
    vehicles = jasmine.createSpyObj('VehicleService', ['createVehicle', 'updateVehicle']);
    component = new CreateVehicleComponent({} as any, {} as any, messages, vehicles);
  });

  it('does not send a vehicle without a registration', () => {
    component.registration = '   ';

    component.newVehicle();

    expect(vehicles.createVehicle).not.toHaveBeenCalled();
    expect(messages.add).toHaveBeenCalledWith(jasmine.objectContaining({ severity: 'error', detail: 'Indique a matrícula.' }));
  });

  it('sends a vehicle with a registration and clears the form', () => {
    vehicles.createVehicle.and.returnValue(of({}));
    component.registration = 'AA-00-AA';

    component.newVehicle();

    expect(vehicles.createVehicle).toHaveBeenCalled();
    expect(component.registration).toBeUndefined();
  });

  it('shows why the server refused the vehicle and keeps the form', () => {
    vehicles.createVehicle.and.returnValue(throwError(() => ({ error: { message: 'Recusado.' } })));
    component.registration = 'AA-00-AA';

    component.newVehicle();

    expect(messages.add).toHaveBeenCalledWith(jasmine.objectContaining({ severity: 'error', detail: 'Recusado.' }));
    expect(component.registration).toBe('AA-00-AA');
  });

  it('loads and saves the road tax date when editing', () => {
    vehicles.getVehicle = jasmine.createSpy().and.returnValue(of({ registration: 'AA-00-AA', roadTaxDate: '2027-03-01' }));
    vehicles.updateVehicle.and.returnValue(of({}));
    const editing = new CreateVehicleComponent({} as any, { snapshot: { params: { vehicleId: '5' } } } as any, messages, vehicles);
    editing.ngOnInit();

    editing.newVehicle();

    expect(vehicles.updateVehicle).toHaveBeenCalledWith(5, jasmine.objectContaining({ roadTaxDate: new Date('2027-03-01') }));
  });
});
