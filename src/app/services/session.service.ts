import { Injectable, inject, signal } from '@angular/core';
import { UserApiResponse } from '../models/users';
import { UsersService } from './users.service';

@Injectable({
  providedIn: 'root'
})
export class SessionService {

  private readonly usersService = inject(UsersService);

  private readonly _currentUser = signal<UserApiResponse | null>(null);

  readonly currentUser = this._currentUser.asReadonly();

  setCurrentUser(id: number): void {
    this.usersService.buscarPorId(id).subscribe(user => {
      this._currentUser.set(user);
    });
  }
}

