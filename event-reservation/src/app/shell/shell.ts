import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

@Component({
	selector: 'app-shell',
	standalone: true,
	imports: [CommonModule, RouterOutlet],
	templateUrl: './shell.html',
	styleUrl: './shell.scss'
})
export class ShellComponent {
	private readonly auth = inject(AuthService);
	private readonly router = inject(Router);

	navigateToEvents() {
		this.router.navigate(['/events']);
	}

	logout() {
		this.auth.logout().subscribe({
			next: () => {
				this.router.navigate(['/login']);
			},
			error: () => {
				// Even if logout API fails, navigate to login
				this.router.navigate(['/login']);
			}
		});
	}
}