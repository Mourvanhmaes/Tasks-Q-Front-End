import { Component, inject, OnInit } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AuthService } from './auth/auth.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss'
})
export class AppComponent implements OnInit {

  authService = inject(AuthService);

  title = 'tasksQ';

  ngOnInit() {
    if (this.authService.estaLogado()) {
      this.authService.me().subscribe({
        error: () => this.authService.logout()
      });
    }
  }

}