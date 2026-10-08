import AuthService from "../services/AuthService.ts";
import UserData from "../dtos/UserData.ts";

// usage: npm run admin:create -- <username> <email> <password>
const [username, email, password] = process.argv.slice(2);

try {
  await AuthService.createAdmin(new UserData(username, email, password));
  console.log(`Administrator created with credentials:`);
  console.log(`Username: ${username}`);
  console.log(`Email: ${email}`);
  console.log(`Password: ${password}`);
  process.exit(0);
} catch (error) {
  console.error((error as Error).message);
  process.exit(1);
}
