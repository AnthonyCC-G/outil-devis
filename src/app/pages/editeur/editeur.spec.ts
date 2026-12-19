import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Editeur } from './editeur';
import { provideRouter } from '@angular/router';

describe('Editeur', () => {
  let component: Editeur;
  let fixture: ComponentFixture<Editeur>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Editeur],
      // Un routeur vide suffit : on ne teste pas la navigation, seulement que la page se crée.
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(Editeur);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
