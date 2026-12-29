import { TestBed } from '@angular/core/testing';
import { HomeComponent } from './home.component';

describe('HomeComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HomeComponent],
    }).compileComponents();
  });

  it('should render the IoT lab image and hidden heading', () => {
    const fixture = TestBed.createComponent(HomeComponent);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const heading = element.querySelector('h1.visually-hidden') as HTMLElement;
    const images = element.querySelectorAll('img');
    const image = images[0] as HTMLImageElement;

    expect(element.querySelector('main')).toBeTruthy();
    expect(heading.textContent).toContain('Panel principal');
    expect(images.length).toBe(1);
    expect(image.getAttribute('src')).toBe('/images/iot-lab.svg');
    expect(image.getAttribute('alt')).toBe(
      'Laboratorio IoT con dispositivos y sensores conectados',
    );
    expect(image.classList).toContain('img-fluid');
    expect(image.classList).toContain('rounded');
    expect(image.classList).toContain('shadow-sm');
    expect(image.classList).toContain('home-image');
  });

  it('should not render session data or navigation actions', () => {
    const fixture = TestBed.createComponent(HomeComponent);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;

    expect(element.querySelector('button')).toBeNull();
    expect(element.querySelector('a')).toBeNull();
    expect(element.textContent).not.toContain('JWT');
    expect(element.textContent).not.toContain('Cerrar sesión');
    expect(element.textContent).not.toContain('Publicar mensaje MQTT');
    expect(element.textContent).not.toContain('laura@example.com');
  });
});
