import { HttpHeaders } from "@angular/common/http";
import { secrets } from "./secrets";

export const environment = {
  production: false,
  apiUrl: `http://${window.location.hostname}:8090`,
  googleMapsApiKey: secrets.googleMapsApiKey,

  sentryDsn: '',

  httpOptions: {
    headers: new HttpHeaders({
      'Content-Type': 'application/json',
      'Accept': 'application/json'
    })
  },
};
