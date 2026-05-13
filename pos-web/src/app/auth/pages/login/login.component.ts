import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import {
  ReactiveFormsModule, FormBuilder,
  Validators, AbstractControl,
  FormGroup,
} from '@angular/forms';

import { ButtonModule }    from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { MessageModule }   from 'primeng/message';
import { ToastModule }     from 'primeng/toast';
import { MessageService }  from 'primeng/api';

import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule,
    ButtonModule, InputTextModule, MessageModule, ToastModule,
  ],
  providers: [MessageService],
  templateUrl: './login.component.html',
})
export class LoginComponent {
  loading      = signal(false);
  errorMessage = signal('');
  showPassword = signal(false);

  year = new Date().getFullYear();

  form: FormGroup;

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router,
  ) {
    this.form = this.fb.group({
    email:    ['admin@pos.dev', [Validators.required, Validators.email]],
    password: ['Admin1234!',   [Validators.required, Validators.minLength(6)]],
  });
  }

  get emailCtrl(): AbstractControl  { return this.form.get('email')!; }
  get passwordCtrl(): AbstractControl { return this.form.get('password')!; }

  onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.loading.set(true);
    this.errorMessage.set('');

    const { email, password } = this.form.value;

    this.authService.login(email!, password!).subscribe({
      next: () => {
        this.loading.set(false);
        this.router.navigate(['/dashboard']);
      },
      error: (err) => {
        this.loading.set(false);
        this.errorMessage.set(
          err.status === 401
            ? 'Email o contraseña incorrectos'
            : 'Error al conectar con el servidor',
        );
      },
    });
  }
}