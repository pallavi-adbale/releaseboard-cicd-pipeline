def deploy(String name) {
    sh """
    sed -e 's|ENV_NAME|${name}|g' -e 's|IMAGE_NAME|${env.IMAGE}|g' K8s/app.yaml | kubectl apply -f -
    kubectl rollout status deployment/releaseboard -n ${name} --timeout=120s
    """
}

pipeline {
    agent any
    environment {
        IMAGE = "pallaviadbale/releaseboard:${env.BUILD_NUMBER}"
    }
    stages {
        stage('Test') {
            steps { dir('app') { sh 'npm ci && npm test' } }
        }
        stage('Build') {
            steps { sh 'docker build --build-arg APP_VERSION=$BUILD_NUMBER -t $IMAGE .' }
        }
        stage('Security Scan') {
            steps { sh 'trivy image --exit-code 1 --ignore-unfixed --severity HIGH,CRITICAL $IMAGE' }
        }
        stage('Push') {
            steps {
                withCredentials([usernamePassword(credentialsId: 'dockerhub-creds', usernameVariable: 'DOCKER_USER', passwordVariable: 'DOCKER_PASS')]) {
                    sh 'echo $DOCKER_PASS | docker login -u $DOCKER_USER --password-stdin'
                    sh 'docker push $IMAGE'
                }
            }
        }
        stage('Dev') {
            steps { script { deploy('dev') } }
        }
        stage('Staging') {
            steps { script { deploy('staging') } }
        }
        stage('Approval') {
            steps { input message: 'Do you want to deploy to Production?' }
        }
        stage('Prod') {
            steps { script { deploy('prod') } }
        }
    }
}