pipeline {
  agent any
  options { timeout(time: 10, unit: 'MINUTES') }
  triggers { pollSCM('H/2 * * * *') }
  environment { APP = "ubuntu@APP_VM_PRIVATE_IP" }
  stages {
    stage('Check files') {
      steps { sh 'test -f site/index.html && test -f site/login.html && test -f site/auth.js && grep -q Safehold site/index.html' }
    }
    stage('Deploy') {
      steps {
        sshagent(['app-vm-ssh']) {
          sh 'ssh -o StrictHostKeyChecking=accept-new $APP "cd ~/safehold && ./deploy.sh"'
        }
      }
    }
    stage('Smoke test') {
      steps { sh 'curl -fsS --retry 5 --retry-delay 3 http://APP_VM_PRIVATE_IP | grep -q Safehold' }
    }
  }
}
