pipeline {
    agent any

    environment {
        BACKEND_IMG = "webapp-backend:${env.BRANCH_NAME}-${env.BUILD_NUMBER}"
        FRONTEND_IMG = "webapp-frontend:${env.BRANCH_NAME}-${env.BUILD_NUMBER}"
    }

    stages {
        stage('Test') {
            parallel {
                stage('Backend Unit Tests') {
                    steps {
                        script {
                            dir('backend') {
                                def exitCode = sh(returnStatus: true, script: '''
                                    mkdir -p reports
                                    docker run --rm -v "$(pwd)":/app -w /app node:20-alpine \
                                      sh -c 'node --test --test-reporter=junit --test-reporter-destination=/app/reports/junit.xml'
                                ''')
                                junit 'reports/junit.xml'
                                if (exitCode != 0) {
                                    error("Backend unit tests failed (exit code ${exitCode})")
                                }
                            }
                        }
                    }
                }
                stage('Frontend Sanity Check') {
                    steps {
                        dir('frontend') {
                            sh 'test -f index.html && grep -q "CI/CD Demo App" index.html'
                        }
                    }
                }
            }
        }

        stage('Build Docker Images') {
            steps {
                sh "docker build -t ${BACKEND_IMG} ./backend"
                sh "docker build -t ${FRONTEND_IMG} ./frontend"
            }
        }

        stage('Deploy to Dev') {
            when { branch 'dev' }
            steps {
                sh '''
                    docker rm -f webapp-backend-dev webapp-frontend-dev || true
                    docker run -d --name webapp-backend-dev -e APP_ENV=dev -p 3001:3000 ${BACKEND_IMG}
                    docker run -d --name webapp-frontend-dev -p 8081:80 ${FRONTEND_IMG}
                '''
            }
        }

        stage('Deploy to Prod') {
            when { branch 'main' }
            steps {
                input message: 'Approve deployment to Production?'
                sh '''
                    docker rm -f webapp-backend-prod webapp-frontend-prod || true
                    docker run -d --name webapp-backend-prod -e APP_ENV=production -p 3000:3000 ${BACKEND_IMG}
                    docker run -d --name webapp-frontend-prod -p 8080:80 ${FRONTEND_IMG}
                '''
            }
        }
    }

    post {
        always {
            sh 'docker image prune -f'
        }
    }
}